// Prices for the public version. Same exports and shapes as the personal version's providers/stocks.js.
//   Without a key   closing prices from the SEC, a few weeks old, for the chart on a company page
//   With a key      Twelve Data, through the reader's own free account, for that reader only
// One Twelve Data request brings a year of daily prices, today included. Everything but the shortest
// and longest charts is worked out from that, to stay inside the free plan's limits.
import { COMPANIES } from '../config/companies.js';
import { SETTINGS } from '../config/settings.js';
import * as cache from '../src/core/cache.js';
import { getBytes, getJSON, pooled } from '../src/core/http.js';
import { marketStatus } from '../src/core/market.js';
import { getPriceKey } from '../src/core/price-key.js';
import { adjustSplits, fileNames, joinCloses, parseCloses, unzipText } from '../src/lib/closes.js';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const keyed = Boolean(getPriceKey());

export const CHART_RANGES = keyed
  ? { '1D': ['5min', 78], '5D': ['15min', 130], '1M': 31, '6M': 183, YTD: 'ytd', '1Y': 366, '5Y': ['1week', 261], MAX: ['1month', 600] }
  : { '1M': 31, ALL: 400 };

// ---- Twelve Data

const PER_MINUTE = 8; // the free plan's limits
const PER_DAY = 780;

/** Takes up to `n` requests from the allowance, which all tabs share. `spare` leaves some for charts. */
function take(n, spare = 0) {
  const now = Date.now();
  let used = {};
  try { used = JSON.parse(localStorage.getItem('price-requests')) ?? {}; } catch { /* start again */ }
  if (used.day !== iso(now)) used = { day: iso(now), count: 0, times: used.times ?? [] };
  used.times = used.times.filter((t) => now - t < 62_000);
  const free = Math.max(0, Math.min(n, PER_MINUTE - spare - used.times.length, PER_DAY - used.count));
  used.times.push(...Array(free).fill(now));
  used.count += free;
  localStorage.setItem('price-requests', JSON.stringify(used));
  return free;
}

/** Bars from oldest to newest: [{ time, close, high, low }]. */
export async function series(symbol, interval, size, key = getPriceKey()) {
  const params = new URLSearchParams({ symbol, interval, outputsize: size });
  const json = await getJSON(`https://api.twelvedata.com/time_series?${params}`, undefined, { Authorization: `apikey ${key}` });
  if (json.status === 'error') throw new Error(json.code === 401 ? 'Twelve Data did not accept the key' : json.code === 429 ? 'Daily or minute limit reached' : json.message || 'No prices');
  const bars = (json.values ?? []).map((v) => ({ time: v.datetime, close: Number(v.close), high: Number(v.high), low: Number(v.low) })).filter((b) => b.close > 0).reverse();
  if (!bars.length) throw new Error('No prices');
  return bars;
}

const isOpen = () => marketStatus(Date.now(), null, SETTINGS) === 'open';
const isDue = (e) => !e || Date.now() - e.at > (isOpen() ? 25 * MIN : 12 * HOUR) || (e.open && !isOpen());
const readDays = async () => (await cache.read('days'))?.data ?? {};

/** Refreshes the saved daily prices that are due, a few at a time. */
async function refreshDays(symbols, spare) {
  const days = await readDays();
  const due = symbols.filter((s) => isDue(days[s])).sort((a, b) => (days[a]?.at ?? 0) - (days[b]?.at ?? 0));
  const now = due.slice(0, due.length ? take(due.length, spare) : 0);
  if (!now.length) return days;
  const open = isOpen();
  const results = await pooled(now, 3, (s) => series(s, '1day', 260));
  results.forEach((r, i) => {
    if (r.status === 'rejected') { // try it again later, after the others
      if (days[now[i]]) days[now[i]].at = Date.now() - 20 * MIN;
      return;
    }
    const bars = r.value;
    days[now[i]] = {
      at: Date.now(), open, points: bars.map((b) => [b.time.slice(0, 10), b.close]), dayLow: bars.at(-1).low, dayHigh: bars.at(-1).high,
      yearLow: Math.min(...bars.map((b) => b.low)), yearHigh: Math.max(...bars.map((b) => b.high)),
    };
  });
  await cache.write('days', { data: days, fetchedAt: Date.now() });
  if (results.every((r) => r.status === 'rejected')) throw results[0].reason;
  return days;
}

export async function fetchQuotes(symbols) {
  if (!keyed) return {};
  const days = await refreshDays(symbols, 2);
  const out = {};
  for (const s of symbols) {
    const p = days[s]?.points;
    if (p?.length) out[s] = { price: p.at(-1)[1], prevClose: p.at(-2)?.[1], spark: [], time: days[s].at };
  }
  if (!Object.keys(out).length) throw new Error('Waiting for prices');
  return out;
}

const startOf = { '5D': null, '1M': () => iso(Date.now() - 31 * DAY), YTD: () => `${new Date().getUTCFullYear()}-01-01` };

export async function fetchBaselines(symbols, period) {
  if (!keyed) return {};
  const days = await readDays();
  const out = {};
  for (const s of symbols) {
    const p = days[s]?.points;
    if (!p?.length) continue;
    const from = period === '5D' ? Math.max(0, p.length - 5) : p.findIndex(([d]) => d >= startOf[period]());
    if (from < 0) continue;
    const partial = from === 0;
    out[s] = { base: p[Math.max(0, from - 1)][1], spark: p.slice(from).map((x) => x[1]).filter((_, i, a) => a.length <= 40 || i % Math.ceil(a.length / 40) === 0 || i === a.length - 1), partial };
  }
  if (!Object.keys(out).length) throw new Error('Waiting for prices');
  return out;
}

// The market's hours come from the calendar in config/settings.js.
export const fetchSession = async () => null;

/** The part of a list of [date, close] inside a range, with the close before it as the base. */
function within(points, span) {
  const last = Date.parse(points.at(-1)[0]);
  const start = span === 'ytd' ? `${new Date(last).getUTCFullYear()}-01-01` : iso(last - span * DAY);
  const from = Math.max(0, points.findIndex(([d]) => d >= start));
  return { intraday: false, points: points.slice(from).map(([time, value]) => ({ time, value })), base: points[Math.max(0, from - 1)][1], sinceListing: false };
}

async function keyedChart(symbol, range) {
  const days = (await refreshDays([symbol], 0).catch(() => readDays()))[symbol];
  if (!days) throw new Error('Waiting for prices');
  const meta = { dayLow: days.dayLow, dayHigh: days.dayHigh, yearLow: days.yearLow, yearHigh: days.yearHigh, source: { name: 'Data provided by Twelve Data', url: 'https://twelvedata.com/' } };
  const spec = CHART_RANGES[range];
  if (!Array.isArray(spec)) return { ...within(days.points, spec), meta };
  if (!take(1)) throw new Error('Request limit reached');
  let bars = await series(symbol, ...spec);
  const intraday = spec[0].endsWith('min');
  if (range === '1D') bars = bars.filter((b) => b.time.slice(0, 10) === bars.at(-1).time.slice(0, 10));
  const first = bars[0].time.slice(0, 10);
  return {
    intraday, meta, sinceListing: false,
    points: bars.map((b) => ({ time: intraday ? Date.parse(`${b.time.replace(' ', 'T')}Z`) / 1000 : b.time.slice(0, 10), value: b.close })),
    base: (intraday && days.points.findLast(([d]) => d < first)?.[1]) || bars[0].close,
  };
}

// ---- The SEC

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

async function secChart(symbol, range) {
  const { closes } = await navigator.locks.request('ai-terminal:closes', loadCloses);
  const points = adjustSplits(closes[symbol] ?? []);
  if (points.length < 2) throw new Error('No closing prices');
  return { ...within(points, CHART_RANGES[range]), meta: { asOf: points.at(-1)[0], source: { name: 'SEC fails-to-deliver data', url: 'https://www.sec.gov/data-research/sec-markets-data/fails-deliver-data' } } };
}

export const fetchChart = keyed ? keyedChart : secChart;
