import { EDITION } from '../config/edition.js';
import { BACKUP_OUTLETS, FAST_FEEDS, NEWS_FEEDS, ON_TOPIC } from '../config/sources.js';
import { aboutWhom } from '../src/lib/breaking.js';
import { dedupe } from '../src/lib/dedupe.js';
import { trustOf } from '../src/lib/rank.js';
import { readFeeds } from './feeds.js';
import { agree } from '../src/lib/stamps.js';
import { searchPress } from './press.js';

const isRelevant = (i) => i.title.search(ON_TOPIC) >= 0 || Boolean(aboutWhom(i.title));

/** Industry news feeds: { feeds: { id: items }, failed }. */
export async function fetchNews(prev) {
  const data = await readFeeds(NEWS_FEEDS, prev, isRelevant);
  for (const { id, relevant } of NEWS_FEEDS) if (relevant && data.feeds[id]) data.feeds[id] = data.feeds[id].filter(isRelevant);
  return data;
}

/** The quickest feeds, limited to our subjects. Same shape as fetchNews. */
export async function fetchWire(prev) {
  if (!FAST_FEEDS.length) return { feeds: {}, failed: [] };
  const data = await readFeeds(FAST_FEEDS, prev, isRelevant);
  for (const [id, items] of Object.entries(data.feeds)) data.feeds[id] = items.filter(isRelevant);
  return data;
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const mentions = (company) => company.match ?? new RegExp(`\\b${escape(company.name)}`, 'i');

const FEW = 8;
const KEEP = 60 * 86_400_000;

/**
 * Headlines that name the company, from outlets we trust, newest first. If hardly anyone
 * covered it, adds other outlets so the page is not empty. `loaded` is articles the feeds
 * already brought in, and `prev` the last result, which is kept for two months.
 */
export async function fetchCompanyNews(company, loaded = [], prev = []) {
  const named = mentions(company);
  const about = (items) => items.filter((i) => named.test(i.title));
  const newest = (items) => dedupe(items.sort((a, b) => b.ts - a.ts)).slice(0, 60);
  if (!EDITION.pressSearch) return newest(about(loaded));
  // If the search fails, the feeds may still have something.
  const found = await searchPress(company.ticker).catch((err) => { if (loaded.length) return []; throw err; });
  const old = (prev ?? []).filter((i) => Date.now() - i.ts < KEEP);
  const known = new Set();
  const all = about(agree([...loaded, ...found, ...old])).filter((i) => !known.has(i.url) && known.add(i.url));
  const trusted = all.filter((i) => trustOf(i.source) > 0);
  return newest(trusted.length >= FEW ? trusted : [...trusted, ...all.filter((i) => trustOf(i.source) === 0 && BACKUP_OUTLETS.test(i.source))]);
}

/** Free-text search: every loaded headline, and Yahoo Finance. The best match comes first. */
export async function searchArticles(text, loaded = []) {
  const words = text.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const hits = (i) => words.filter((w) => i.title.toLowerCase().includes(w)).length;
  const found = await searchPress(text).catch((err) => { if (loaded.length) return []; throw err; });
  const items = [...loaded, ...found].filter((i) => hits(i) >= Math.max(1, words.length / 2) && (i.category === 'lab' || trustOf(i.source) > 0));
  return dedupe(items.sort((a, b) => b.ts - a.ts)).sort((a, b) => hits(b) - hits(a) || b.ts - a.ts).slice(0, 50);
}
