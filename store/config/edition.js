// The public version. See config/edition.js.
export const EDITION = {
  store: true,
  prices: typeof window !== 'undefined' && Boolean(localStorage.getItem('price-key')), // current prices need the reader's own key (src/core/price-key.js)
  pressSearch: false,
  name: '',
};
