import { getText } from '../src/core/http.js';
import { parseFeed } from '../src/lib/rss.js';
import { BLOCKED_HEADLINES, BLOCKED_OUTLETS } from '../config/sources.js';

/** Google News appends " - Outlet" to every headline. */
export const stripOutlet = (title, outlet) =>
  (outlet && title.endsWith(` - ${outlet}`) ? title.slice(0, -outlet.length - 3) : title).trim();

/** Searches Google News. Results come back newest first. */
export async function searchNews(query, days) {
  const params = new URLSearchParams({ q: `${query} when:${days}d`, hl: 'en-CA', gl: 'CA', ceid: 'CA:en' });
  const items = parseFeed(await getText(`https://news.google.com/rss/search?${params}`));
  return items
    .filter((i) => !BLOCKED_OUTLETS.includes(i.outlet) && !BLOCKED_HEADLINES.test(i.title))
    // Google's summary only repeats the headline, so drop it.
    .map(({ title, url, ts, outlet }) => ({ title: stripOutlet(title, outlet), url, ts, source: outlet || 'Google News' }))
    .filter((i) => i.title && !i.title.startsWith('- '));
}
