// Writes plain sentences from numbers. No network and no AI.
import { formatPct } from './format.js';

/** Splits a move into what the market, the group and the company itself did. */
export function describeMove({ name, pct, group, groupName, market }) {
  if (!Number.isFinite(pct)) return '';
  const parts = [`${name} ${formatPct(pct)}`];
  if (Number.isFinite(group)) parts.push(`${groupName} peers ${formatPct(group)}`);
  if (Number.isFinite(market)) parts.push(`QQQ ${formatPct(market)}`);
  const peers = Number.isFinite(group) ? group : market;
  let read = '';
  if (Math.abs(pct) < 1) read = 'No meaningful move.';
  else if (Number.isFinite(peers)) {
    const same = Math.sign(peers) === Math.sign(pct);
    if (same && Math.abs(peers) >= Math.abs(pct) * 0.6) read = 'Sector move, little that is stock-specific.';
    else if (same && Math.abs(peers) >= Math.abs(pct) * 0.3) read = 'Part sector, part idiosyncratic.';
    else read = `Mostly idiosyncratic: ${formatPct(pct - peers)} relative to peers.`;
  }
  return `${parts.join(' vs. ')}. ${read}`.trim();
}

const SYMBOLS = { USD: '$', EUR: '€', TWD: 'NT$', CAD: 'C$', GBP: '£', JPY: '¥' };
export const symbolOf = (currency) => SYMBOLS[currency] ?? `${currency} `;

/** 115840000000 -> "$115.8B" */
export function money(n, currency = 'USD') {
  if (!Number.isFinite(n)) return 'n/a';
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(n);
  const [div, unit] = abs >= 1e12 ? [1e12, 'T'] : abs >= 1e9 ? [1e9, 'B'] : abs >= 1e6 ? [1e6, 'M'] : [1, ''];
  const v = abs / div;
  return `${sign}${symbolOf(currency)}${v.toFixed(unit && v < 100 ? 1 : unit === 'M' ? 0 : 1)}${unit}`;
}

export const growth = (now, before) => (Number.isFinite(now) && before > 0 ? (now / before - 1) * 100 : NaN);
export const share = (part, whole) => (Number.isFinite(part) && whole > 0 ? part / whole * 100 : NaN);

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export const longDate = (iso) => date.format(Date.parse(iso));
export const monthOf = (iso) => month.format(Date.parse(iso));

/** The rows to compare: latest, the one before, and a year earlier. */
export function comparison({ period, rows }) {
  const latest = rows.at(-1);
  const target = Date.parse(latest.end) - 364 * 86_400_000;
  const yearAgo = rows.find((r) => Math.abs(Date.parse(r.end) - target) < 25 * 86_400_000) ?? null;
  return { latest, previous: rows.at(-2) ?? null, yearAgo: period === 'quarter' ? yearAgo : null };
}

const signed = (n, digits = 0) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(digits)}`;

/** The latest quarter in the usual shorthand. */
export function describeResults(fin) {
  const { latest, previous, yearAgo } = comparison(fin);
  const $ = (n) => money(n, fin.currency);
  const yearly = fin.period === 'year';
  const yoy = growth(latest.revenue, (yearly ? previous : yearAgo)?.revenue);
  const qoq = yearly ? NaN : growth(latest.revenue, previous?.revenue);
  const yearBefore = previous && fin.rows.find((r) => Math.abs(Date.parse(r.end) - Date.parse(previous.end) + 364 * 86_400_000) < 25 * 86_400_000);
  const was = yearly ? NaN : growth(previous?.revenue, yearBefore?.revenue);
  const moves = [Number.isFinite(yoy) && `${signed(yoy)}% y/y`, Number.isFinite(qoq) && `${signed(qoq)}% q/q`].filter(Boolean).join(', ');
  const trend = Number.isFinite(was) && Number.isFinite(yoy) && Math.abs(yoy - was) >= 3 ? ` Growth ${yoy > was ? 'accelerated' : 'decelerated'} from ${signed(was)}% y/y.` : '';
  const out = [`Revenue ${$(latest.revenue)}${moves ? ` (${moves})` : ''}.${trend}`];
  const margin = share(latest.operatingIncome, latest.revenue);
  const base = yearly ? previous : yearAgo;
  const before = share(base?.operatingIncome, base?.revenue);
  if (Number.isFinite(margin)) out.push(`Operating margin ${margin.toFixed(1)}%${Number.isFinite(before) ? `, ${signed((margin - before) * 100)} bps y/y` : ''}.`);
  if (Number.isFinite(latest.cashFlow) && Number.isFinite(latest.capex)) out.push(`FCF ${$(latest.cashFlow - latest.capex)} on ${$(latest.capex)} of capex.`);
  return out.join(' ');
}

const dayMonth = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
/** "Dec 9" */
export const shortDate = (iso) => dayMonth.format(Date.parse(iso));
