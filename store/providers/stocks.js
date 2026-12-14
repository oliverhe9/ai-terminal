// Prices for the public version: closing prices from the SEC, a few weeks old, for the second tab on
// a company page. Current prices are in TradingView's frames (src/ui/tradingview.js). Same exports as
// the personal version's providers/stocks.js.
import { COMPANIES } from '../config/companies.js';
import { SETTINGS } from '../config/settings.js';
import * as cache from '../src/core/cache.js';
import { getBytes } from '../src/core/http.js';
import { adjustSplits, fileNames, joinCloses, parseCloses, unzipText } from '../src/lib/closes.js';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

export const CHART_RANGES = { '1M': 31, ALL: 400 };

// The watchlist shows no prices in this version.
export const fetchQuotes = async () => ({});
export const fetchBaselines = async () => ({});
// The market's hours come from the calendar in config/settings.js.
export const fetchSession = async () => null;

/** The part of a list of [date, close] inside a range, with the close before it as the base. */
function within(points, span) {
  const last = Date.parse(points.at(-1)[0]);
  const start = iso(last - span * DAY);
  const from = Math.max(0, points.findIndex(([d]) => d >= start));
  return { intraday: false, points: points.slice(from).map(([time, value]) => ({ time, value })), base: points[Math.max(0, from - 1)][1], sinceListing: false };
}

const FILES = 4; // about two months the first time; more builds up as new files come out

/** Adds any new files to the saved closes. Everyone's closes come in one file. */
async function loadCloses() {
  const entry = await cache.read('closes');
  const saved = entry?.data ?? { files: {}, closes: {} };
  if (entry && Date.now() - entry.fetchedAt < 12 * HOUR) return saved;
  const tickers = COMPANIES.map((c) => c.ticker);
  let failed = null;
  for (const name of fileNames(Date.now(), FILES)) {
    if (saved.files[name]) continue;
    try {
      const text = await unzipText(await getBytes(`https://www.sec.gov/files/data/fails-deliver-data/cnsfails${name}.zip`, 30_000));
      const found = parseCloses(text, tickers, SETTINGS.holidays);
      for (const t of Object.keys(found)) saved.closes[t] = joinCloses(saved.closes[t], found[t]);
      saved.files[name] = true;
    } catch (err) {
      if (!/HTTP 404/.test(err.message)) failed = err; // 404 means the file is not out yet
    }
  }
  if (failed && !Object.keys(saved.closes).length) throw failed;
  await cache.write('closes', { data: saved, fetchedAt: failed ? Date.now() - 11 * HOUR : Date.now() });
  return saved;
}

export async function fetchChart(symbol, range) {
  const { closes } = await navigator.locks.request('ai-terminal:closes', loadCloses);
  const points = adjustSplits(closes[symbol] ?? []);
  if (points.length < 2) throw new Error('No closing prices');
  return { ...within(points, CHART_RANGES[range]), meta: { asOf: points.at(-1)[0], source: { name: 'SEC fails-to-deliver data', url: 'https://www.sec.gov/data-research/sec-markets-data/fails-deliver-data' } } };
}
