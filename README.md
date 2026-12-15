# Cambix para Chrome e Edge

Extensão Manifest V3 para simular compras e converter preços em USD, ZAR, EUR, GBP e CAD para meticais. A calculadora também converte BRL (a deteção de preços em páginas não inclui BRL). A extensão consulta o câmbio do mercado e coloca o markup dos bancos BCI, BIM, FNB e Standard Bank.

1. Abra `chrome://extensions` ou `edge://extensions`.
2. Ative o modo de programador.
3. Clique em **Carregar sem compactação** e selecione esta pasta `extension`.

Clique no ícone da extensão para abrir a barra lateral. O painel usa Inter e permite escolher entre os modos claro e escuro. A calculadora oferece as taxas de mercado, Binance, BIM, BCI, FNB e Standard Bank num menu suspenso. Em páginas web, use **Converter preços** para acrescentar o valor estimado em MZN ao lado de cada preço encontrado. Depois da primeira conversão, mudar a taxa no menu atualiza automaticamente os preços da página. **Reverter** restaura o texto original na página atual. Ao escolher **Converter** ou **Ignorar** no convite, a decisão fica guardada por site e o convite não volta a aparecer. Converter pelo convite ou pela barra lateral também ativa a conversão automática nas próximas visitas ao mesmo site. **Converter preços** na barra lateral pode alterar uma escolha anterior de **Ignorar**. Pode desligar a deteção e a conversão automáticas na barra lateral.

O modo **Binance** usa o mercado paralelo: o servidor Cambix consulta os anúncios de venda de USDT por MZN no Binance P2P e guarda-os durante 10 minutos. O preço depende do valor: compra-se primeiro ao vendedor mais barato e, quando o saldo dele acaba, passa-se ao seguinte, por isso o preço apresentado é a média ponderada para a quantidade de USDT necessária (na calculadora e em cada preço convertido na página). Como 1 USDT vale 1 USD, a taxa das outras moedas (ZAR, EUR, GBP, CAD, BRL) usa a taxa cruzada oficial dessa moeda contra o USD. Se o Binance falhar, os outros modos continuam a funcionar e o modo Binance fica indisponível. O cálculo está em `usdt-book.js` e deve ficar igual ao de `cambix/services/api.js`.

As taxas são guardadas durante 10 minutos. Quando o servidor falha, a extensão usa a última taxa guardada e identifica-a como antiga. Sem taxa guardada, a conversão fica indisponível. As margens BIM (1.065207), BCI (1.044415), FNB (1.05966) e Standard Bank (1.047374) coincidem com `cambix/services/api.js`.

O detetor reconhece formatos de preços usados em lojas como Takealot, Amazon.co.za, Vinted, Bob Shop, eBay, MRP, Makro, Evetech e Amazon.com. No Takealot, também reconhece preços "From R", preços com desconto e preços em que o símbolo e o número estão em elementos separados. Preços anteriores riscados não são convertidos. Também funciona em outras lojas que mostram preços identificados por R, $, €, £ ou códigos de moeda. Para etiquetas de preço sem símbolo, usa a moeda declarada pela página ou a região do site. Preços carregados depois da abertura da página são detetados e, se a página já estiver convertida, recebem a conversão automaticamente.

Preços em imagens, canvas e campos editáveis não são detetados. O símbolo `$` é interpretado como USD. O botão na barra lateral faz uma nova procura quando necessário.

Inter é distribuída sob a SIL Open Font License; consulte `fonts/OFL.txt`.
