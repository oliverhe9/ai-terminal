// TradingView's widgets, for the public version: their page inside a frame, showing their data.
// None of their code runs in the extension, and the extension cannot read what is in the frame.
// Their terms require the logo in the frame and the credit under it. Do not remove or cover either.
// US prices in widgets are 15 minutes late, because exchanges charge for real-time ones.
import { COMPANIES, SEGMENTS } from '../../config/companies.js';
import { extLink, h } from '../lib/dom.js';
import { createBlock } from './parts.js';

const symbolOf = (company) => `${company.exchange ?? 'NASDAQ'}:${company.ticker}`;

/**
 * A widget in a frame. Offline, Chrome would fill the frame with its own error page, so a
 * message stands in for it and the frame loads again once the connection is back.
 */
function widget(kind, title, options) {
  const settings = { colorTheme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', isTransparent: true, width: '100%', height: '100%', ...options, 'page-uri': location.host + location.pathname };
  const src = `https://www.tradingview-widget.com/embed-widget/${kind}/?locale=en#${encodeURIComponent(JSON.stringify(settings))}`;
  const box = h('div', { class: 'widget' });
  const frame = () => h('iframe', {
    title, src,
    sandbox: 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox', // it may open links, but not move this page
  });
  const offline = () => h('p', { class: 'empty', role: 'status' }, 'Prices need a connection. They will appear when you are back online.');
  // Chrome loads lazy frames in background tabs too, so the frame is made only once the reader
  // can see it: the tab in front and the panel on screen.
  let seen = false;
  let showing = null;
  const show = () => {
    const want = !navigator.onLine ? 'offline' : seen && document.visibilityState === 'visible' ? 'frame' : 'wait';
    if (want === showing || (want === 'wait' && showing === 'frame')) return;
    showing = want;
    box.replaceChildren(...(want === 'frame' ? [frame()] : want === 'offline' ? [offline()] : []));
  };
  new IntersectionObserver((seenNow) => { if (seenNow.some((e) => e.isIntersecting)) { seen = true; show(); } }).observe(box);
  show();
  addEventListener('online', show);
  addEventListener('offline', show);
  document.addEventListener('visibilitychange', show);
  return box;
}

const credit = (url, text) => h('p', { class: 'credit' }, extLink(url, { class: 'inline-link' }, text), ' by TradingView. US prices are 15 minutes late. Not investment advice.');

/** The price chart of one company. */
export function priceWidget(company) {
  const symbol = symbolOf(company);
  const block = createBlock({ title: 'Price' });
  block.draw(1, () => h('div', { class: 'chart-fill' }, widget('symbol-overview', `${company.name} share price chart from TradingView`, {
    symbols: [[`${symbol}|1D`]], chartOnly: false, hideDateRanges: false, hideMarketStatus: false, hideSymbolLogo: true, showVolume: false,
    scalePosition: 'right', scaleMode: 'Normal', fontSize: '11', valuesTracking: '1', changeMode: 'price-and-percent', chartType: 'line',
    dateRanges: ['1d|5', '5d|15', '1m|60', '6m|1D', '12m|1D', '60m|1W', 'all|1M'],
  }), credit(`https://www.tradingview.com/symbols/${symbol.replace(':', '-')}/`, `${company.ticker} stock chart`)));
  return block;
}

/** Prices of the whole watchlist in one table. */
export function priceTable() {
  const block = createBlock({ title: 'Prices' });
  block.draw(1, () => h('div', { class: 'chart-fill' }, widget('market-quotes', 'Share prices of the companies in the list, from TradingView', {
    showSymbolLogo: false,
    symbolsGroups: SEGMENTS.map((s) => ({ name: s.name, symbols: COMPANIES.filter((c) => c.segment === s.id).map((c) => ({ name: symbolOf(c), displayName: c.name })) })),
  }), credit('https://www.tradingview.com/markets/', 'Stock quotes')));
  return block;
}
