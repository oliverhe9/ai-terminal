// Reads a list of feeds from config/sources.js. Shared by the news and labs providers.
import { getText, pooled } from '../src/core/http.js';
import { parseFeed } from '../src/lib/rss.js';
import { linkKey, pageTime, settle } from '../src/lib/stamps.js';
import { plainText, safeUrl, truncate } from '../src/lib/text.js';
import { FEED_LIMITS } from '../config/sources.js';

/** anthropic.com/news has no feed, but the page embeds its article list as JSON. */
export function parseAnthropicPage(html) {
  // Undo the escaping of JSON held inside a script string (\" and \u0026).
  const text = html.replace(/\\+u([\da-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))).replace(/\\"/g, '"');
  const field = (s, name) => s.match(new RegExp(`"${name}":"([^"]*)"`))?.[1];
  const seen = new Map();
  for (const part of text.split('"_type":"article"').slice(1)) {
    const record = part.slice(0, 1200);
    const title = field(record, 'title');
    const slug = record.match(/"slug":\{[^}]*?"current":"([^"]+)"/)?.[1];
    const date = field(record, 'publishedOn');
    if (!title || !slug || !date || seen.has(slug)) continue;
    const section = field(record, 'articleType') === 'research' ? 'research' : 'news';
    seen.set(slug, {
      title: plainText(title),
      url: safeUrl(field(record, 'linkedUrl') || `/${section}/${slug}`, 'https://www.anthropic.com'),
      ts: Date.parse(date),
      dateOnly: !date.includes('T'),
    });
  }
  const items = [...seen.values()].filter((i) => i.url && i.ts).sort((a, b) => b.ts - a.ts);
  if (!items.length) throw new Error('Anthropic page layout changed');
  return items;
}

// Some servers hand out copies hours old unless the address is new. This one changes every two minutes.
const freshUrl = (f) => (f.fresh ? `${f.url}${f.url.includes('?') ? '&' : '?'}t=${Math.floor(Date.now() / 120_000)}` : f.url);

const READERS = {
  rss: async (f) => parseFeed(await getText(freshUrl(f))),
  'anthropic-page': async (f) => parseAnthropicPage(await getText(f.url)),
};

/**
 * False when Chrome has not granted the feed's site, as after an update that added one and before
 * the extension is reloaded. Asking anyway would only log an error.
 */
async function permitted(url) {
  const ask = globalThis.chrome?.permissions?.contains;
  return !ask || ask.call(chrome.permissions, { origins: [`${new URL(url).origin}/*`] });
}

const PAGES_A_LOOK = 8;
const PAGE_MAX_AGE = 5 * 86_400_000; // as far back as Top news goes
const pageTimes = new Map(); // two feeds can list one article

/** Reads the first publication time from a few article pages, newest first. The answer is remembered. */
async function askPages(items, seen, keep) {
  const wanted = items.filter((i) => i.ask && Date.now() - i.stamp < PAGE_MAX_AGE && keep(i)).sort((a, b) => b.stamp - a.stamp).slice(0, PAGES_A_LOOK);
  await pooled(wanted, PAGES_A_LOOK, async (item) => {
    const key = linkKey(item.url);
    const stamp = item.stamp;
    if (!pageTimes.has(key)) {
      try {
        pageTimes.set(key, pageTime(await getText(item.url)));
      } catch (err) {
        if (!/HTTP 4\d\d/.test(err.message)) return; // a passing problem: ask again next time
        pageTimes.set(key, null);
      }
    }
    const time = pageTimes.get(key);
    seen[key] = time ? Math.min(time, stamp) : -stamp;
    if (time) { item.ts = seen[key]; delete item.dateOnly; }
  });
}

/** One feed's items, with corrected times: { items, memory }. `keep` says which articles matter. */
export async function readFeed(feed, memory, keep = () => true) {
  if (!await permitted(feed.url)) throw new Error('Chrome has not granted this site yet');
  let items = await READERS[feed.type](feed);
  if (feed.only) items = items.filter((i) => feed.only.test(i.url));
  const settled = settle(feed, items.map((i) => ({ ...i, stamp: i.ts })), memory);
  if (feed.page) await askPages(settled.items, settled.memory.seen, keep);
  items = settled.items.sort((a, b) => b.ts - a.ts).slice(0, feed.keepDays ? FEED_LIMITS.perKept : FEED_LIMITS.perFeed).map(({ title, url, ts, dateOnly, summary }) => ({
    title, url, ts, ...(dateOnly && { dateOnly }), ...(summary && { summary: truncate(summary, 190) }),
    source: feed.name, category: feed.category,
  }));
  return { items, memory: settled.memory };
}

/**
 * Reads every feed. Returns { feeds: { id: items }, failed: [names], memory }, where `memory` holds
 * the first time each article was seen with (src/lib/stamps.js).
 * A feed that fails keeps its previous items. Throws only if every feed fails.
 */
export async function readFeeds(list, prev, keep) {
  const results = await pooled(list, 6, (f) => readFeed(f, prev?.memory?.[f.id], keep));
  const out = { feeds: {}, failed: [], memory: {} };
  results.forEach((r, i) => {
    const { id, name } = list[i];
    if (r.status === 'fulfilled') {
      out.feeds[id] = r.value.items;
      out.memory[id] = r.value.memory;
    } else {
      out.failed.push(name);
      if (prev?.feeds?.[id]) out.feeds[id] = prev.feeds[id];
      if (prev?.memory?.[id]) out.memory[id] = prev.memory[id];
    }
  });
  if (out.failed.length === list.length) throw new Error('No feeds could be reached');
  for (const { id, keepDays } of list) {
    if (!keepDays || !out.feeds[id]) continue;
    const oldest = Date.now() - keepDays * 86_400_000;
    const seen = new Set();
    out.feeds[id] = [...out.feeds[id], ...(prev?.feeds?.[id] ?? [])].filter((i) => i.ts >= oldest && !seen.has(i.url) && seen.add(i.url)).slice(0, FEED_LIMITS.perKept);
  }
  return out;
}

/** Every item from every feed, newest first. */
export function mergeFeeds(data, maxAgeDays, now = Date.now()) {
  const oldest = now - maxAgeDays * 86_400_000;
  return Object.values(data?.feeds ?? {}).flat().filter((i) => i.ts >= oldest).sort((a, b) => b.ts - a.ts);
}
