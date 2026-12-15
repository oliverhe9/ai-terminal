// News about one company or subject, from Yahoo Finance, which carries many outlets.
import { getJSON } from '../src/core/http.js';
import { isClickbait } from '../src/lib/rank.js';
import { plainText, safeUrl } from '../src/lib/text.js';

/** Articles for a ticker or words: [{ title, url, ts, source }], newest first. */
export async function searchPress(text) {
  const params = new URLSearchParams({ q: text, quotesCount: '0', newsCount: '50' });
  const { news = [] } = await getJSON(`https://query1.finance.yahoo.com/v1/finance/search?${params}`);
  return news
    .map((n) => ({ title: plainText(n.title), url: safeUrl(n.link), ts: n.providerPublishTime * 1000, source: n.publisher || 'Yahoo Finance' }))
    .filter((i) => i.url && i.ts && i.title.length > 18 && !isClickbait(i.title))
    .sort((a, b) => b.ts - a.ts);
}
