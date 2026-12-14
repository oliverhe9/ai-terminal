import { getText } from '../src/core/http.js';
import { parseFeed } from '../src/lib/rss.js';
import { isClickbait } from '../src/lib/rank.js';
import { PRESS_SITES } from '../config/sources.js';

const DAY = 86_400_000;
const PRESS = `(${PRESS_SITES.map((s) => `site:${s}`).join(' OR ')})`;

/** Google News appends " - Outlet" to every headline. */
export const stripOutlet = (title, outlet) =>
  (outlet && title.endsWith(` - ${outlet}`) ? title.slice(0, -outlet.length - 3) : title).replace(/ - (The )?(Wall Street Journal|New York Times)$/, '').trim();

/**
 * Searches Google News. Results come back newest first, without clickbait.
 * `press: true` limits the search to the outlets in PRESS_SITES.
 */
export async function searchNews(query, days, { press = false } = {}) {
  const q = press ? `(${query}) ${PRESS} when:${days}d` : `${query} when:${days}d`;
  const params = new URLSearchParams({ q, hl: 'en-CA', gl: 'CA', ceid: 'CA:en' });
  const items = parseFeed(await getText(`https://news.google.com/rss/search?${params}`));
  const oldest = Date.now() - days * DAY; // Google ignores when: on some searches
  return items
    // Google's summary only repeats the headline, so drop it.
    .map(({ title, url, ts, outlet }) => ({ title: stripOutlet(title, outlet), url, ts, source: outlet || 'Google News' }))
    .filter((i) => i.ts >= oldest && i.title.length > 18 && !i.title.startsWith('- ') && !isClickbait(i.title));
}
