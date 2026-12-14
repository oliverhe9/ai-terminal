// The reader's own Twelve Data key, for the public version. It stays in this browser and is sent
// only to Twelve Data.
const SLOT = 'price-key';
const inPage = typeof window !== 'undefined';
export const getPriceKey = () => (inPage ? localStorage.getItem(SLOT) ?? '' : '');
export const setPriceKey = (key) => (key ? localStorage.setItem(SLOT, key) : localStorage.removeItem(SLOT));
