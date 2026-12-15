// Binance P2P USDT price for a given amount, shared by the side panel and the content script.
// Each ad sells only so much USDT at its own price, so a bigger purchase takes from the cheapest ad
// first and moves up to dearer ones. asks = [{ price, qty }] sorted from the cheapest.
// Keep in step with usdtRateForAmount and usdtRateForSpend in cambix/services/api.js.
(function (root) {
  // Average price in MZN per USDT when buying `usdt` USDT.
  function rateForAmount(asks, usdt) {
    let remaining = usdt;
    let cost = 0;
    for (const { price, qty } of asks) {
      const taken = Math.min(remaining, qty);
      cost += taken * price;
      remaining -= taken;
      if (remaining <= 0) break;
    }
    const bought = usdt - remaining;
    return { rate: cost / bought, usdt: bought, filled: remaining <= 0 };
  }

  // Average price in MZN per USDT when spending `mzn` MZN.
  function rateForSpend(asks, mzn) {
    let remaining = mzn;
    let bought = 0;
    for (const { price, qty } of asks) {
      const adCost = price * qty;
      if (remaining <= adCost) {
        bought += remaining / price;
        remaining = 0;
        break;
      }
      bought += qty;
      remaining -= adCost;
    }
    return { rate: (mzn - remaining) / bought, usdt: bought, filled: remaining <= 0 };
  }

  root.CambixUsdt = { rateForAmount, rateForSpend };
})(typeof window !== "undefined" ? window : globalThis);
