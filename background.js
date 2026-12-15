const ENDPOINT = "https://cambix-server.rakei.co.za/api/bancomoc/exchangerates-weekly";
const BINANCE_P2P_ENDPOINT = "https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search";
const CACHE_KEY = "cambix_rates_v5";
const CACHE_TTL = 60 * 60 * 1000;
const MARKUPS = { market: 1, bim: 1.065207, bci: 1.044415, fnb: 1.05966 };
const REQUIRED = ["USD", "ZAR", "EUR", "GBP", "CAD"];
// BRL is optional so the extension keeps working with a server that does not send it yet.
const SUPPORTED = [...REQUIRED, "BRL"];

let inFlight = null;

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

async function fetchP2pMedian(tradeType) {
  const response = await fetch(BINANCE_P2P_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      fiat: "MZN", asset: "USDT", tradeType, page: 1, rows: 10,
      countries: [], payTypes: [], publisherType: null, proMerchantAds: false, shieldMerchantAds: false
    })
  });
  if (!response.ok) throw new Error(`Binance indisponível (${response.status})`);
  const payload = await response.json();
  const prices = (payload?.data || []).map((ad) => Number(ad?.adv?.price)).filter((price) => price > 0).sort((a, b) => a - b);
  if (prices.length < 3) throw new Error("Poucos anúncios no Binance P2P");
  // The median ignores one-off ads with a strange price.
  return prices[Math.floor(prices.length / 2)];
}

// Black market USDT price in MZN: the middle of what sellers ask (BUY ads) and what buyers pay (SELL ads).
async function getBlackMarketUsdtMzn() {
  const [buyPrice, sellPrice] = await Promise.all([fetchP2pMedian("BUY"), fetchP2pMedian("SELL")]);
  return (buyPrice + sellPrice) / 2;
}

async function getRates(force = false) {
  const { [CACHE_KEY]: cached } = await chrome.storage.local.get(CACHE_KEY);
  if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL) {
    return { ...cached, stale: false };
  }

  if (!inFlight) {
    inFlight = (async () => {
      const response = await fetch(ENDPOINT, { cache: "no-store" });
      if (!response.ok) throw new Error(`Servidor indisponível (${response.status})`);
      const payload = await response.json();
      const values = payload?.rates?.[0]?.values;
      if (!Array.isArray(values)) throw new Error("Resposta de taxas inválida");

      const rates = {};
      for (const row of values) {
        if (!SUPPORTED.includes(row.currency) || !Number.isFinite(row.buy) || !Number.isFinite(row.sell)) continue;
        const market = (row.buy + row.sell) / 2;
        if (market <= 0) continue;
        rates[row.currency] = Object.fromEntries(
          Object.entries(MARKUPS).map(([mode, factor]) => [mode, market * factor])
        );
      }
      if (REQUIRED.some((code) => !rates[code])) throw new Error("Faltam moedas na resposta do servidor");

      // USDT is worth 1 USD, so every currency follows the Binance price scaled by its official cross rate to USD.
      // If Binance fails, the other modes keep working and "usdt" is simply missing.
      try {
        const usdtMzn = await getBlackMarketUsdtMzn();
        for (const code of Object.keys(rates)) {
          rates[code].usdt = usdtMzn * (rates[code].market / rates.USD.market);
        }
      } catch {}

      const entry = { rates, fetchedAt: Date.now() };
      await chrome.storage.local.set({ [CACHE_KEY]: entry });
      return { ...entry, stale: false };
    })().finally(() => { inFlight = null; });
  }

  try {
    return await inFlight;
  } catch (error) {
    if (cached?.rates) return { ...cached, stale: true };
    throw error;
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.local.get(["cambix_mode", "cambix_auto_detect"]);
  await chrome.storage.local.set({
    cambix_mode: ["market", "usdt", "bim", "bci", "fnb"].includes(current.cambix_mode) ? current.cambix_mode : "market",
    cambix_auto_detect: current.cambix_auto_detect ?? true
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "CAMBIX_GET_RATES") return false;
  getRates(Boolean(message.force))
    .then((data) => sendResponse({ ok: true, ...data }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});
