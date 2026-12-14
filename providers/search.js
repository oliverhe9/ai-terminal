import { getJSON } from '../src/core/http.js';

/** US-listed stocks matching a name or ticker: [{ ticker, name, exchange }]. */
export async function searchStocks(text) {
  const params = new URLSearchParams({ q: text, quotesCount: '8', newsCount: '0' });
  const { quotes = [] } = await getJSON(`https://query1.finance.yahoo.com/v1/finance/search?${params}`);
  return quotes
    .filter((q) => q.quoteType === 'EQUITY' && /^[A-Z][A-Z-]{0,5}$/.test(q.symbol))
    .map((q) => ({ ticker: q.symbol, name: q.longname || q.shortname || q.symbol, exchange: q.exchDisp || '' }));
}
