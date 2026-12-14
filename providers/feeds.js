// Reads a list of feeds from config/sources.js. Shared by the news and labs providers.
import { getText, pooled } from '../src/core/http.js';
import { parseFeed } from '../src/lib/rss.js';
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

const READERS = {
  rss: async (f) => parseFeed(await getText(f.url)),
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

export async function readFeed(feed) {
  if (!await permitted(feed.url)) throw new Error('Chrome has not granted this site yet');
  let items = await READERS[feed.type](feed);
  if (feed.only) items = items.filter((i) => feed.only.test(i.url));
  return items.slice(0, feed.keepDays ? FEED_LIMITS.perKept : FEED_LIMITS.perFeed).map(({ title, url, ts, dateOnly, summary }) => ({
    title, url, ts, ...(dateOnly && { dateOnly }), ...(summary && { summary: truncate(summary, 190) }),
    source: feed.name, category: feed.category,
  }));
}

/**
 * Reads every feed. Returns { feeds: { id: items }, failed: [names] }.
 * A feed that fails keeps its previous items. Throws only if every feed fails.
 */
export async function readFeeds(list, prev) {
  const results = await pooled(list, 6, readFeed);
  const out = { feeds: {}, failed: [] };
  results.forEach((r, i) => {
    const { id, name } = list[i];
    if (r.status === 'fulfilled') {
      out.feeds[id] = r.value;
    } else {
      out.failed.push(name);
      if (prev?.feeds?.[id]) out.feeds[id] = prev.feeds[id];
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
