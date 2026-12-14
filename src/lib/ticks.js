// Merges live prices into the stored quotes.

/**
 * Returns new quotes, or the same object if nothing changed.
 * Before the open, a quote moves to the pre-market price against the last close. After the
 * close, the day's price and change stay, and the later price goes in `after`.
 */
export function applyTicks(quotes, ticks) {
  let out = quotes;
  for (const t of ticks) {
    const q = out?.[t.symbol];
    if (!q) continue;
    let next = null;
    if (t.hours === 'post') {
      if (t.time > (q.after?.time ?? 0)) next = { ...q, after: { price: t.price, pct: t.pct, time: t.time } };
    } else if (t.time > q.time) {
      const prevClose = Number.isFinite(t.pct) && t.pct > -100 ? t.price / (1 + t.pct / 100) : q.prevClose;
      next = { ...q, price: t.price, prevClose, time: t.time, spark: t.hours === 'regular' ? [...q.spark.slice(0, -1), t.price] : q.spark, after: null };
    }
    if (next) out = { ...out, [t.symbol]: next };
  }
  return out;
}
