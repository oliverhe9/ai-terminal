// Stock data from Yahoo Finance's public (unofficial) endpoints. To switch to another
// service, keep these exports and their return shapes and change only this file.
import { getJSON, pooled } from '../src/core/http.js';

const HOST = 'https://query1.finance.yahoo.com/v8/finance';
const BATCH = 20; // Yahoo rejects larger batches
const SPARK_POINTS = 40;
const DAY = 86_400_000;

const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

export function thin(values, max = SPARK_POINTS) {
  if (values.length <= max) return values;
  const step = (values.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => values[Math.round(i * step)]);
}

async function spark(symbols, range, interval) {
  const results = await pooled(chunk(symbols, BATCH), 2, (batch) =>
    getJSON(`${HOST}/spark?symbols=${batch.map(encodeURIComponent).join(',')}&range=${range}&interval=${interval}`));
  const ok = results.filter((r) => r.status === 'fulfilled');
  if (!ok.length) throw results[0].reason;
  const out = {};
  for (const r of ok) {
    for (const [symbol, s] of Object.entries(r.value)) {
      const points = (s?.close ?? [])
        .map((c, i) => [s.timestamp[i] * 1000, c])
        .filter(([, c]) => Number.isFinite(c));
      out[symbol] = { points, base: s?.chartPreviousClose };
    }
  }
  return out;
}

/**
 * Latest prices. Returns { SYMBOL: { price, prevClose, spark, time } }.
 * Symbols that come back empty (such as before the open) keep their previous value.
 */
export async function fetchQuotes(symbols, prev) {
  const raw = await spark(symbols, '1d', '15m');
  const out = {};
  for (const s of symbols) {
    const q = raw[s];
    if (q?.points.length && prev?.[s]?.time > q.points.at(-1)[0]) {
      out[s] = prev[s]; // the live stream is ahead
    } else if (q?.points.length) {
      out[s] = { price: q.points.at(-1)[1], prevClose: q.base, spark: thin(q.points.map((p) => p[1])), time: q.points.at(-1)[0] };
    } else if (prev?.[s]) {
      out[s] = prev[s];
    }
  }
  if (!Object.keys(out).length) throw new Error('Yahoo returned no prices');
  return out;
}

const PERIODS = { '5D': ['5d', '30m'], '1M': ['1mo', '1d'], YTD: ['ytd', '1d'] };

/**
 * Reference prices for one period. Returns { SYMBOL: { base, spark, partial } }.
 * `base` is the last close before the period began. For a company that listed part-way
 * through, it is the first trade, and `partial` is true.
 */
export async function fetchBaselines(symbols, period, prev) {
  const raw = await spark(symbols, ...PERIODS[period]);
  const start = Math.min(...Object.values(raw).filter((q) => q.points.length).map((q) => q.points[0][0]));
  const out = {};
  for (const s of symbols) {
    const q = raw[s];
    if (q?.points.length && q.base > 0) {
      out[s] = { base: q.base, spark: thin(q.points.map((p) => p[1])), partial: q.points[0][0] - start > 2 * DAY };
    } else if (prev?.[s]) {
      out[s] = prev[s];
    }
  }
  if (!Object.keys(out).length) throw new Error('Yahoo returned no history');
  return out;
}

async function chart(symbol, range, interval) {
  const json = await getJSON(`${HOST}/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`);
  const result = json.chart?.result?.[0];
  if (!result) throw new Error(json.chart?.error?.description ?? 'Yahoo returned no chart');
  return result;
}

export const CHART_RANGES = {
  '1D': ['1d', '5m'], '5D': ['5d', '15m'], '1M': ['1mo', '1d'], '6M': ['6mo', '1d'],
  YTD: ['ytd', '1d'], '1Y': ['1y', '1d'], '5Y': ['5y', '1wk'], MAX: ['max', '1mo'],
};

/**
 * One company's chart. Points are { time, value }: `time` is a YYYY-MM-DD string for daily
 * and weekly data, or seconds shifted to exchange time for intraday data.
 */
export async function fetchChart(symbol, range) {
  const r = await chart(symbol, ...CHART_RANGES[range]);
  const m = r.meta;
  const intraday = range === '1D' || range === '5D';
  const closes = r.indicators.quote[0].close ?? [];
  const times = r.timestamp ?? [];
  const byTime = new Map(); // the live bar can repeat a date; the last one wins
  times.forEach((t, i) => {
    if (!Number.isFinite(closes[i])) return;
    const local = t + m.gmtoffset;
    byTime.set(intraday ? local : new Date(local * 1000).toISOString().slice(0, 10), closes[i]);
  });
  if (!byTime.size) throw new Error('No chart data for this range');
  return {
    intraday,
    points: [...byTime].map(([time, value]) => ({ time, value })),
    base: m.chartPreviousClose,
    sinceListing: (m.firstTradeDate ?? 0) * 1000 >= times[0] * 1000 - DAY,
    meta: {
      fullName: m.longName, exchange: m.fullExchangeName, currency: m.currency,
      dayLow: m.regularMarketDayLow, dayHigh: m.regularMarketDayHigh,
      yearLow: m.fiftyTwoWeekLow, yearHigh: m.fiftyTwoWeekHigh, volume: m.regularMarketVolume,
    },
  };
}

/** The current US trading day: { pre, regular, post }, each { start, end } in epoch ms. */
export async function fetchSession() {
  const { currentTradingPeriod: p } = (await chart('SPY', '1d', '1d')).meta;
  const ms = ({ start, end }) => ({ start: start * 1000, end: end * 1000 });
  return { pre: ms(p.pre), regular: ms(p.regular), post: ms(p.post) };
}
