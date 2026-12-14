const MIN = 60_000;

export function timeAgo(ts, now = Date.now()) {
  if (!ts) return '';
  const d = Math.max(0, now - ts);
  if (d < MIN) return 'now';
  if (d < 60 * MIN) return `${Math.floor(d / MIN)}m`;
  if (d < 1440 * MIN) return `${Math.floor(d / (60 * MIN))}h`;
  const days = Math.floor(d / (1440 * MIN));
  if (days < 30) return `${days}d`;
  return days < 365 ? `${Math.floor(days / 30)}mo` : `${Math.floor(days / 365)}y`;
}

const price2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPrice = (n) => (Number.isFinite(n) ? price2.format(n) : '—');
export const formatPct = (n) => (Number.isFinite(n) ? `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}%` : '—');
export const formatChange = (n) => (Number.isFinite(n) ? `${n >= 0 ? '+' : '−'}${price2.format(Math.abs(n))}` : '—');
export const formatCount = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n ?? 0));
export const direction = (n) => (!Number.isFinite(n) || n === 0 ? 'flat' : n > 0 ? 'up' : 'down');
export const pctChange = (price, base) => (Number.isFinite(price) && base > 0 ? (price / base - 1) * 100 : NaN);
