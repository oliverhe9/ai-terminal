import { BACKUP_OUTLETS, FAST_FEEDS, NEWS_FEEDS, ON_TOPIC } from '../config/sources.js';
import { pooled } from '../src/core/http.js';
import { dedupe } from '../src/lib/dedupe.js';
import { trustOf } from '../src/lib/rank.js';
import { readFeeds } from './feeds.js';
import { searchNews } from './google-news.js';

/** Industry news feeds: { feeds: { id: items }, failed }. */
export const fetchNews = (prev) => readFeeds(NEWS_FEEDS, prev);

/** The quickest feeds, limited to our subjects. Same shape as fetchNews. */
export async function fetchWire(prev) {
  const data = await readFeeds(FAST_FEEDS, prev);
  for (const [id, items] of Object.entries(data.feeds)) data.feeds[id] = items.filter((i) => i.title.search(ON_TOPIC) >= 0);
  return data;
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const mentions = (company) => company.match ?? new RegExp(`\\b${escape(company.name)}`, 'i');

const FEW = 8;

/**
 * Headlines that name the company, from outlets we trust, newest first. Looks back two
 * months. If hardly anyone covered it, adds other outlets so the page is not empty.
 */
export async function fetchCompanyNews(company) {
  const name = company.search ?? `"${company.name}"`;
  const named = mentions(company);
  const results = await pooled([
    () => searchNews(name, 60, { press: true }),
    () => searchNews(`(${name}) (shares OR stock OR earnings)`, 14),
  ], 2, (run) => run());
  const ok = results.filter((r) => r.status === 'fulfilled');
  if (!ok.length) throw results[0].reason;
  let items = ok.flatMap((r) => r.value).filter((i) => named.test(i.title) && trustOf(i.source) > 0);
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
