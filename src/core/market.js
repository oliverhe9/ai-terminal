// US market hours, worked out in New York time.

const PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', hourCycle: 'h23', weekday: 'short',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

export function newYork(ms) {
  const p = Object.fromEntries(PARTS.formatToParts(ms).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, weekday: p.weekday.slice(0, 3), minutes: +p.hour * 60 + +p.minute };
}

const DAY_HERE = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' });
/** The reader's own calendar day, as YYYY-MM-DD, and minutes after their midnight. */
export const here = (ms) => ({ date: DAY_HERE.format(ms), minutes: new Date(ms).getHours() * 60 + new Date(ms).getMinutes() });

/**
 * @param now      epoch ms
 * @param session  { pre, regular, post } each { start, end } in epoch ms, from Yahoo, or null
 * @param calendar { holidays, earlyCloses } as YYYY-MM-DD strings
 * @returns 'pre' | 'open' | 'after' | 'closed'
 *
 * Yahoo's hours are used only when they are for today. Otherwise the calendar decides.
 */
export function marketStatus(now, session, { holidays, earlyCloses }) {
  const ny = newYork(now);
  if (ny.weekday === 'Sat' || ny.weekday === 'Sun' || holidays.includes(ny.date)) return 'closed';

  if (session && newYork(session.regular.start).date === ny.date) {
    const within = (s) => now >= s.start && now < s.end;
    if (within(session.regular)) return 'open';
    if (within(session.pre)) return 'pre';
    if (within(session.post)) return 'after';
    return 'closed';
  }

  const early = earlyCloses.includes(ny.date);
  const close = early ? 13 * 60 : 16 * 60;
  const postEnd = early ? 17 * 60 : 20 * 60;
  if (ny.minutes < 4 * 60 || ny.minutes >= postEnd) return 'closed';
  if (ny.minutes < 9 * 60 + 30) return 'pre';
  return ny.minutes < close ? 'open' : 'after';
}

export const STATUS_LABELS = { pre: 'Market opens soon', open: 'Market open', after: 'After hours', closed: 'Market closed' };
