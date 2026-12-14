// Every piece of remote data the page uses, and how often it refreshes.
import { SETTINGS } from '../config/settings.js';
import { COMPANIES, INDICES, LABS } from '../config/companies.js';
import { define, getState } from './core/scheduler.js';
import { marketStatus, newYork } from './core/market.js';
import { fetchBaselines, fetchChart, fetchQuotes, fetchSession } from '../providers/stocks.js';
import { fetchCompanyNews, fetchNews } from '../providers/news.js';
import { fetchLabHeadlines, fetchLabNews, fetchLabPosts } from '../providers/labs.js';
import { fetchPapers } from '../providers/papers.js';
import { fetchDiscussions } from '../providers/community.js';
import { pctChange } from './lib/format.js';

const T = SETTINGS.refresh;
export const PERIODS = ['1D', '5D', '1M', 'YTD'];
const symbols = [...COMPANIES, ...INDICES].map((c) => c.ticker);

export const currentStatus = () => marketStatus(Date.now(), getState('session').data, SETTINGS);
const quoteTtl = () => (currentStatus() === 'open' ? T.quotesOpen : T.quotesClosed);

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
  define({ key: 'news', ttl: T.news, fetch: fetchNews });
  define({ key: 'labPosts', ttl: T.news, fetch: fetchLabPosts });
  define({ key: 'labNews', ttl: T.news, fetch: fetchLabHeadlines });
  define({ key: 'papers', ttl: T.papers, fetch: fetchPapers });
  define({ key: 'discuss', ttl: T.community, fetch: fetchDiscussions });
}

// Defined only when a detail view opens. Pruned from storage after a few days.
export const ON_DEMAND = ['chart:', 'company:', 'lab:'];

export function defineChart(ticker, range) {
  const key = `chart:${ticker}:${range}`;
  define({ key, ttl: range === '1D' ? quoteTtl : T.longCharts, fetch: () => fetchChart(ticker, range) });
  return key;
}

export function defineCompanyNews(ticker) {
  const key = `company:${ticker}`;
  define({ key, ttl: T.news, fetch: () => fetchCompanyNews(COMPANIES.find((c) => c.ticker === ticker)) });
  return key;
}

export function defineLabNews(id) {
  const key = `lab:${id}`;
  define({ key, ttl: T.news, fetch: () => fetchLabNews(LABS.find((l) => l.id === id)) });
  return key;
}

/** One symbol's price and % change over a period: { price, base, pct, spark, partial }. */
export function quoteFor(symbol, period) {
  const q = getState('quotes').data?.[symbol];
  if (!q) return { price: NaN, base: NaN, pct: NaN, spark: [], partial: false };
  if (period === '1D') return { price: q.price, base: q.prevClose, pct: pctChange(q.price, q.prevClose), spark: q.spark, partial: false };
  const b = getState(`base:${period}`).data?.[symbol];
  return { price: q.price, base: b?.base, pct: pctChange(q.price, b?.base), spark: b?.spark ?? [], partial: Boolean(b?.partial) };
}
