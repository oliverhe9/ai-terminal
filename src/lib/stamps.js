// Works out when an article was first published. Many outlets move the date in their feed each
// time they edit a story, so a feed's date alone can make yesterday's news look minutes old.
//
// The rule everywhere: show a time only if it is known to be the first publication. Otherwise the
// item is marked `dateOnly`, which shows its day without a time and keeps it out of Breaking.
import { newYork } from '../core/market.js';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const REMEMBER = 10 * DAY;
const LOOK_GAP = 5 * 60_000; // looks closer together than this pin down when a story appeared
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** A short name for a link, without its tracking parameters. */
export function linkKey(url) {
  let n = 5381;
  for (const c of url.replace(/[?#].*$/, '')) n = (Math.imul(n, 33) ^ c.charCodeAt(0)) >>> 0;
  return n.toString(36);
}

/** The day written in a link, as UTC midnight, or null. /2026/12/22/, /2026/dec/22/, /12/22/2026/ or 2026-12-22. */
export function linkDay(url) {
  const path = url.replace(/[?#].*$/, '').toLowerCase();
  const ymd = path.match(/\/(20\d\d)[/-](\d\d|[a-z]{3})[/-](\d\d)(?=\/|$)/);
  const mdy = path.match(/\/(\d\d)\/(\d\d)\/(20\d\d)\//);
  const [y, m, d] = ymd ? [ymd[1], ymd[2], ymd[3]] : mdy ? [mdy[3], mdy[1], mdy[2]] : [];
  if (!y) return null;
  const month = /\d/.test(m) ? Number(m) : MONTHS.indexOf(m) + 1;
  return month >= 1 && month <= 12 && Number(d) >= 1 && Number(d) <= 31 ? Date.UTC(Number(y), month - 1, Number(d)) : null;
}

/** True if the link ends in a month (…-2025-7) well before the date given: an old piece run again. */
function isReprint(url, ts) {
  const m = url.replace(/[?#].*$/, '').match(/-(20\d\d)-(\d{1,2})$/);
  return Boolean(m) && Number(m[2]) <= 12 && ts > Date.UTC(Number(m[1]), Number(m[2]), 1) + DAY;
}

const dayOnly = (item, day) => ({ ...item, ts: day, dateOnly: true });
const newYorkDay = (ts) => Date.parse(newYork(ts).date);

/**
 * Corrects the dates of one feed's items. `feed.edits` says its dates move when a story is edited.
 * `memory` is what earlier looks found: { at, seen: { key: time } }, where a negative time is one
 * that could not be confirmed. Returns { items, memory }. An item whose page should be asked for
 * the time has `ask: true`.
 */
export function settle(feed, items, memory, now = Date.now()) {
  const seen = {};
  for (const [key, t] of Object.entries(memory?.seen ?? {})) if (now - Math.abs(t) < REMEMBER) seen[key] = t;
  const watching = memory?.at > 0 && now - memory.at <= LOOK_GAP;
  const out = [];
  for (const item of items) {
    if (isReprint(item.url, item.ts) || item.ts > now + 60_000) continue; // a date in the future is not out yet
    if (item.dateOnly) { out.push(item); continue; }
    const key = linkKey(item.url);
    const known = seen[key];
    const first = known ? Math.min(Math.abs(known), item.ts) : item.ts;
    const day = linkDay(item.url);
    // The day in the link is over, everywhere the outlets are, so this is the time of an edit.
    const moved = day !== null && first > day + (feed.edits ? 29 : 32) * HOUR;
    if (known > 0 && !moved) { seen[key] = first; out.push({ ...item, ts: first }); continue; }
    // It was not there a moment ago and is dated since then, so this is when it came out.
    const appeared = watching && !known && !feed.page && item.ts >= memory.at - 60_000;
    if (!moved && (!feed.edits || appeared)) { seen[key] = first; out.push({ ...item, ts: first }); continue; }
    const asked = known < 0;
    if (asked || !feed.page) seen[key] = -first;
    out.push({ ...dayOnly(item, Math.min(day ?? Infinity, newYorkDay(first))), ...(feed.page && !asked && { ask: true }) });
  }
  return { items: out, memory: { at: now, seen } };
}

/** The first publication time an article page states, or null. A date without a time does not count. */
export function pageTime(html) {
  const found = html.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1]
    ?? html.match(/<meta[^>]*article:published_time"[^>]*content="([^"]+)"/)?.[1]
    ?? html.match(/<meta[^>]*content="([^"]+)"[^>]*article:published_time"/)?.[1];
  return found?.includes('T') && /(Z|[+-]\d\d:?\d\d)$/.test(found) ? Date.parse(found) || null : null;
}

/** When a story first came out, from every outlet that carried it. A day counts from its end. */
export const firstOut = (items) => Math.min(...items.map((i) => (i.dateOnly ? i.ts + 29 * HOUR : i.ts)));

/** One link can arrive from several feeds. Gives every copy the best time known: confirmed, then earliest. */
export function agree(items) {
  const best = new Map();
  for (const i of items) {
    const b = best.get(i.url);
    if (!b || (b.dateOnly && !i.dateOnly) || (Boolean(b.dateOnly) === Boolean(i.dateOnly) && i.ts < b.ts)) best.set(i.url, i);
  }
  return items.map((i) => {
    const b = best.get(i.url);
    if (b.ts === i.ts && Boolean(b.dateOnly) === Boolean(i.dateOnly)) return i;
    const rest = { ...i };
    delete rest.dateOnly;
    return { ...rest, ts: b.ts, ...(b.dateOnly && { dateOnly: true }) };
  });
}
