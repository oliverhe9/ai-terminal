// Writes plain sentences from numbers. No network and no AI.
import { formatPct } from './format.js';

const one = (n) => Math.abs(n).toFixed(1);
const verb = (n) => (n > 0 ? 'rose' : 'fell');

/** Says whether a move looks like company news or a wider trend. */
export function describeMove({ name, pct, group, groupName, market, when }) {
  if (!Number.isFinite(pct)) return '';
  if (Math.abs(pct) < 1) return `${name} barely moved ${when} (${formatPct(pct)}).`;
  const start = `${name} ${verb(pct)} ${one(pct)}% ${when}.`;
  if (!Number.isFinite(group)) {
    return Number.isFinite(market) ? `${start} The Nasdaq-100 ${verb(market)} ${one(market)}%.` : start;
  }
  const others = `Other companies in “${groupName}” ${verb(group)} ${one(group)}% on average`;
  const sameWay = Math.sign(group) === Math.sign(pct);
  if (sameWay && Math.abs(group) >= Math.abs(pct) * 0.6) return `${start} ${others}, so this looks like the whole group moving more than news about ${name}.`;
  if (sameWay && Math.abs(group) >= Math.abs(pct) * 0.3) return `${start} ${others}. So part of this is the group, and part is about ${name} itself.`;
  if (sameWay) return `${start} ${others}, much less. That usually means there is news about ${name} itself.`;
  return `${start} ${others}, the opposite direction. That usually means there is news about ${name} itself.`;
}

const SYMBOLS = { USD: '$', EUR: '€', TWD: 'NT$', CAD: 'C$', GBP: '£', JPY: '¥' };
export const symbolOf = (currency) => SYMBOLS[currency] ?? `${currency} `;

/** 115840000000 -> "$115.8B" */
export function money(n, currency = 'USD') {
  if (!Number.isFinite(n)) return '—';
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

/** Two or three sentences on the latest results. */
export function describeResults(name, fin) {
  const { latest, previous, yearAgo } = comparison(fin);
  const $ = (n) => money(n, fin.currency);
  const out = [];
  const base = yearAgo ?? previous;
  const g = growth(latest.revenue, base?.revenue);
  const change = Math.abs(g) < 0.5 ? 'about the same as' : `${g > 0 ? 'up' : 'down'} ${Math.abs(g).toFixed(0)}% from`;
  out.push(`${name} took in ${$(latest.revenue)} in the ${fin.period} that ended ${longDate(latest.end)}${Number.isFinite(g) ? `, ${change} ${fin.period === 'quarter' && !yearAgo ? 'the quarter before' : 'a year earlier'}` : ''}.`);
  if (yearAgo && previous) {
    const before = growth(previous.revenue, fin.rows.find((r) => Math.abs(Date.parse(r.end) - Date.parse(previous.end) + 364 * 86_400_000) < 25 * 86_400_000)?.revenue);
    if (Number.isFinite(before) && Math.abs(before - g) >= 5) out.push(`Growth is ${g > before ? 'speeding up' : 'slowing down'}: it was ${before.toFixed(0)}% the quarter before.`);
  }
  const keep = share(latest.netIncome, latest.revenue);
  if (latest.netIncome < 0) out.push(`It lost ${$(-latest.netIncome)} after all costs.`);
  else if (Number.isFinite(keep)) out.push(`It kept ${$(latest.netIncome)} as profit, or about ${keep.toFixed(0)} cents of every dollar it sold.`);
  return out.join(' ');
}
