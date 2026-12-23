// Every piece of remote data the page uses, and how often it refreshes.
import { EDITION } from '../config/edition.js';
import { SETTINGS } from '../config/settings.js';
import { COMPANIES, INDICES, LABS } from '../config/companies.js';
import { define, getState } from './core/scheduler.js';
import { marketStatus, newYork } from './core/market.js';
import { fetchBaselines, fetchChart, fetchQuotes, fetchSession } from '../providers/stocks.js';
import { fetchCompanyNews, fetchNews, fetchWire } from '../providers/news.js';
import { fetchLabHeadlines, fetchLabNews, fetchLabPosts } from '../providers/labs.js';
import { fetchFilings, fetchFilingWatch, staleCompanies } from '../providers/filings.js';
import { fetchReleases } from '../providers/release.js';
import { fetchWritten } from '../providers/written.js';
import { fetchPapers } from '../providers/papers.js';
import { fetchDiscussions } from '../providers/community.js';
import { mergeFeeds } from '../providers/feeds.js';
import { pctChange } from './lib/format.js';
import { agree } from './lib/stamps.js';

const T = SETTINGS.refresh;
export const PERIODS = ['1D', '5D', '1M', 'YTD'];
const symbols = [...COMPANIES, ...INDICES].map((c) => c.ticker);

export const currentStatus = () => marketStatus(Date.now(), getState('session').data, SETTINGS);
const quoteTtl = () => (currentStatus() === 'open' ? T.quotesOpen : T.quotesClosed);

/** How old a company's filing list may get. EDGAR takes filings 6:00 to 22:00 New York time on weekdays. */
function watchAge() {
  if (!EDITION.store) return currentStatus() === 'closed' ? T.filingWatchClosed : T.filingWatch;
  const { weekday, minutes } = newYork(Date.now());
  return !['Sat', 'Sun'].includes(weekday) && minutes >= 6 * 60 && minutes < 22 * 60 ? T.filingWatch : T.filingWatchClosed;
}
/** Soon while a batch of companies is still due, otherwise when the oldest one is. */
function watchTtl({ data }) {
  if (staleCompanies(COMPANIES, data, watchAge(), 1).length) return 0;
  const oldest = Math.min(...Object.values(data?.companies ?? {}).map((c) => c.at ?? 0));
  return Math.max(0, oldest + watchAge() - Date.now()) || 0;
}

/** A new trading day moves every baseline, so refetch once the market has opened. */
function baselineTtl({ fetchedAt }) {
  const now = Date.now();
  const openedSince = currentStatus() === 'open'
    && (newYork(fetchedAt).date !== newYork(now).date || newYork(fetchedAt).minutes < 9 * 60 + 31);
  return openedSince ? T.quotesOpen : T.baselines;
}

export function defineAll() {
  define({ key: 'session', ttl: T.session, fetch: fetchSession });
  define({ key: 'quotes', ttl: quoteTtl, fetch: (prev) => fetchQuotes(symbols, prev) });
  for (const p of PERIODS.slice(1)) {
    define({ key: `base:${p}`, ttl: baselineTtl, fetch: (prev) => fetchBaselines(symbols, p, prev) });
  }
  define({ key: 'wire', ttl: T.wire, fetch: fetchWire });
  define({ key: 'news', ttl: T.news, fetch: fetchNews });
  define({ key: 'labPosts', ttl: T.labPosts, fetch: fetchLabPosts });
  define({ key: 'labNews', valid: (d) => isObject(d?.labs), ttl: localTtl, fetch: (prev) => fetchLabHeadlines(prev, loadedStories()) });
  define({ key: 'papers', ttl: T.papers, fetch: fetchPapers });
  define({ key: 'watch', valid: (d) => isObject(d?.companies) && Object.values(d.companies).every((c) => Array.isArray(c?.filings)), ttl: watchTtl, fetch: (prev) => fetchFilingWatch(COMPANIES, prev, { maxAge: watchAge(), batch: 10 }) });
  define({ key: 'written', ttl: T.written, fetch: fetchWritten });
  define({ key: 'discuss', ttl: T.community, fetch: fetchDiscussions });
}

// Defined only when a detail view opens. Pruned from storage after a few days.
export const ON_DEMAND = ['chart:', 'company:', 'lab:', 'filings:', 'releases:', 'quote:'];

// Stocks outside the watchlist, opened from search.
const visitors = new Map();
const shortName = (name) => name.replace(/,? (Incorporated|Inc|Corporation|Corp|Company|Co|Holdings|Limited|Ltd|PLC|N\.V|S\.A)\b\.?.*$/i, '') || name;
export const companyFor = (ticker) => COMPANIES.find((c) => c.ticker === ticker) ?? visitors.get(ticker);
export function addVisitor(ticker, name) {
  if (!companyFor(ticker)) visitors.set(ticker, { ticker, name: shortName(name), segment: null, about: '' });
  const key = `quote:${ticker}`;
  if (!COMPANIES.some((c) => c.ticker === ticker)) define({ key, onDemand: true, ttl: quoteTtl, fetch: (prev) => fetchQuotes([ticker], prev) });
}
export const quoteKey = (ticker) => (visitors.has(ticker) ? `quote:${ticker}` : 'quotes');

export function defineFilings(ticker) {
  const key = `filings:${ticker}`;
  define({ key, onDemand: true, valid: (d) => isObject(d) && Array.isArray(d.filings), ttl: T.filings, fetch: () => fetchFilings(companyFor(ticker)) });
  return key;
}

export function defineReleases(ticker, cik) {
  const key = `releases:${ticker}`;
  define({ key, onDemand: true, ttl: T.filings, fetch: (prev) => fetchReleases(cik, prev) });
  return key;
}

export function defineChart(ticker, range) {
  const key = `chart:${ticker}:${range}`;
  define({ key, onDemand: true, ttl: range === '1D' ? quoteTtl : T.longCharts, fetch: () => fetchChart(ticker, range) });
  return key;
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Every article the feeds have brought in. */
export const loadedStories = () => agree(['wire', 'news', 'labPosts'].flatMap((k) => mergeFeeds(getState(k).data, 60)));
// Picking from what is loaded costs nothing, so it can run often.
const localTtl = ({ data }) => (Object.keys(data?.labs ?? data ?? {}).length ? 60_000 : 4_000);

export function defineCompanyNews(ticker) {
  const key = `company:${ticker}`;
  define({ key, onDemand: true, valid: Array.isArray, ttl: EDITION.pressSearch ? T.companyNews : localTtl, fetch: (prev) => fetchCompanyNews(companyFor(ticker), loadedStories(), prev) });
  return key;
}

export function defineLabNews(id) {
  const key = `lab:${id}`;
  define({ key, onDemand: true, valid: Array.isArray, ttl: localTtl, fetch: async (prev) => fetchLabNews(LABS.find((l) => l.id === id), loadedStories(), prev ?? []) });
  return key;
}

/** One symbol's price and % change over a period: { price, base, pct, spark, partial }. */
export function quoteFor(symbol, period) {
  const q = getState(quoteKey(symbol)).data?.[symbol];
  if (!q) return { price: NaN, base: NaN, pct: NaN, spark: [], partial: false };
  if (period === '1D') return { price: q.price, base: q.prevClose, pct: pctChange(q.price, q.prevClose), spark: q.spark, partial: false };
  const b = getState(`base:${period}`).data?.[symbol];
  return { price: q.price, base: b?.base, pct: pctChange(q.price, b?.base), spark: b?.spark ?? [], partial: Boolean(b?.partial) };
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

/** Average % change of a segment, optionally leaving one company out. */
export function segmentMove(segment, period, except) {
  const moves = COMPANIES.filter((c) => c.segment === segment && c.ticker !== except).map((c) => quoteFor(c.ticker, period).pct).filter(Number.isFinite);
  return moves.length ? mean(moves) : NaN;
}

/** Watchlist companies with a known change, biggest gain first. */
export const ranked = (period) => COMPANIES
  .map((company) => ({ company, ...quoteFor(company.ticker, period) }))
  .filter((q) => Number.isFinite(q.pct))
  .sort((a, b) => b.pct - a.pct);
