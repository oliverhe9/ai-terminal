// Picks the few items that matter enough to interrupt: from trusted outlets and SEC filings.
import { COMPANIES, LABS } from '../../config/companies.js';
import { MAJOR, ON_TOPIC } from '../../config/sources.js';
import { isClickbait, trustOf } from './rank.js';

const HOUR = 3_600_000;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NAMES = [...COMPANIES, ...LABS].map((c) => ({ ticker: c.ticker ?? null, find: c.match ?? new RegExp(`\\b${escape(c.name)}\\b`, 'i') }));

/** The watchlist company or lab a headline is about, if any. */
export const aboutWhom = (title) => NAMES.find((n) => n.find.test(title)) ?? null;

/** True for a trusted report of a big event at a company or lab we follow. */
export const isMajor = (item) => trustOf(item.source) >= 2 && !isClickbait(item.title) && MAJOR.test(item.title) && Boolean(aboutWhom(item.title));

/**
 * Headlines from trusted outlets and key filings, newest first:
 * [{ title, source, url, ts, first, ticker, major }]. `first` is when any outlet first had the story. `watch` is the filing watch data.
 */
export function wireItems(stories, watch, { now = Date.now(), maxAge = 36 * HOUR, limit = 30 } = {}) {
  const recent = (ts) => ts <= now + 60_000 && now - ts < maxAge;
  const news = stories.filter((s) => recent(s.ts) && !s.dateOnly && trustOf(s.source) >= 2 && !isClickbait(s.title) && s.title.search(ON_TOPIC) >= 0)
    .map((s) => ({ title: s.title, source: s.source, url: s.url, ts: s.ts, first: Math.min(s.first ?? s.ts, s.ts), ticker: aboutWhom(s.title)?.ticker ?? null, major: isMajor(s) }));
  const filings = Object.entries(watch?.companies ?? {}).flatMap(([ticker, c]) => c.filings
    .filter((f) => f.at && recent(f.at) && (f.major || f.results || /^(10|20)-/.test(f.form)))
    .map((f) => ({ title: `${COMPANIES.find((x) => x.ticker === ticker)?.name ?? ticker}: ${f.what.toLowerCase()} (${f.form})`, source: 'SEC filing', url: f.url, ts: f.at, first: f.at, ticker, major: f.major || f.results })));
  const seen = new Set(); // some outlets run one story in several feeds
  return [...news, ...filings].sort((a, b) => b.ts - a.ts).filter((i) => !seen.has(i.title) && seen.add(i.title)).slice(0, limit);
}
