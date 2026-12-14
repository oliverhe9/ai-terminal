import { EDITION } from '../config/edition.js';
import { BACKUP_OUTLETS, FAST_FEEDS, NEWS_FEEDS, ON_TOPIC } from '../config/sources.js';
import { pooled } from '../src/core/http.js';
import { aboutWhom } from '../src/lib/breaking.js';
import { dedupe } from '../src/lib/dedupe.js';
import { trustOf } from '../src/lib/rank.js';
import { readFeeds } from './feeds.js';
import { searchNews } from './google-news.js';

const isRelevant = (i) => i.title.search(ON_TOPIC) >= 0 || Boolean(aboutWhom(i.title));

/** Industry news feeds: { feeds: { id: items }, failed }. */
export async function fetchNews(prev) {
  const data = await readFeeds(NEWS_FEEDS, prev);
  for (const { id, relevant } of NEWS_FEEDS) if (relevant && data.feeds[id]) data.feeds[id] = data.feeds[id].filter(isRelevant);
  return data;
}

/** The quickest feeds, limited to our subjects. Same shape as fetchNews. */
export async function fetchWire(prev) {
  if (!FAST_FEEDS.length) return { feeds: {}, failed: [] };
  const data = await readFeeds(FAST_FEEDS, prev);
  for (const [id, items] of Object.entries(data.feeds)) data.feeds[id] = items.filter(isRelevant);
  return data;
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const mentions = (company) => company.match ?? new RegExp(`\\b${escape(company.name)}`, 'i');

const FEW = 8;

/**
 * Headlines that name the company, from outlets we trust, newest first. Looks back two
 * months. If hardly anyone covered it, adds other outlets so the page is not empty.
 * `extra` is articles already loaded: from the reader's own outlets, or all of them when
 * this version has no press search.
 */
export async function fetchCompanyNews(company, extra = []) {
  const name = company.search ?? `"${company.name}"`;
  const named = mentions(company);
  if (!EDITION.pressSearch) return dedupe(extra.filter((i) => named.test(i.title)).sort((a, b) => b.ts - a.ts)).slice(0, 60);
  const results = await pooled([
    () => searchNews(name, 60, { press: true }),
    () => searchNews(`(${name}) (shares OR stock OR earnings)`, 14),
  ], 2, (run) => run());
  const ok = results.filter((r) => r.status === 'fulfilled');
  if (!ok.length) throw results[0].reason;
  let items = [...extra, ...ok.flatMap((r) => r.value)].filter((i) => named.test(i.title) && trustOf(i.source) > 0);
  if (items.length < FEW) {
    const wider = await searchNews(name, 30).catch(() => []);
    items = items.concat(wider.filter((i) => named.test(i.title) && (trustOf(i.source) > 0 || BACKUP_OUTLETS.test(i.source))));
  }
  return dedupe(items.sort((a, b) => b.ts - a.ts)).slice(0, 60);
}

/** Free-text search across trusted outlets. */
export async function searchArticles(text) {
  const items = await searchNews(text, 60, { press: true });
  const words = text.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const hits = (i) => words.filter((w) => i.title.toLowerCase().includes(w)).length;
  return dedupe(items.filter((i) => trustOf(i.source) > 0)).sort((a, b) => hits(b) - hits(a) || b.ts - a.ts).slice(0, 50);
}
