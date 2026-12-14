// The public version. See config/edition.js.
const hasKey = typeof window !== 'undefined' && Boolean(localStorage.getItem('price-key'));
export const EDITION = {
  store: true,
  prices: hasKey, // prices in the watchlist need the reader's own key (src/core/price-key.js)
  widgets: !hasKey, // otherwise TradingView's frames show them (src/ui/tradingview.js)
  pressSearch: false,
  name: '',
};
