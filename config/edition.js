// What this copy can do. scripts/build-store.mjs swaps in store/config/edition.js for the public
// version, which has no prices or press search because those sources do not allow public use.
export const EDITION = {
  store: false,
  widgets: false,     // TradingView's frames, for a version without prices of its own
  prices: true,       // Yahoo quotes, charts and stock search
  pressSearch: true,  // company news and article search through Yahoo
  webSearch: false,   // a web search from the search box (the owner uses the address bar)
  name: 'Oliver',     // who the greeting addresses, unless one is saved on the Settings page
};
