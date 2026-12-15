// Owns every piece of remote data. The UI defines resources, subscribes to them and
// never fetches anything itself.
//
// A resource is { key, ttl, fetch, onDemand }:
//   ttl    milliseconds, or a function (state) => milliseconds
//   fetch  async (previousData) => data. Throw only if nothing useful came back.
//   onDemand  refresh only while a page is following it
//
// Cached data is always shown, however old. The TTL only decides when to refetch.
import * as cache from './cache.js';

const TICK = 5_000;
const RETRY_BASE = 30_000;
const RETRY_EMPTY = 4_000; // sooner when there is nothing to show yet
const RETRY_MAX = 10 * 60_000;

const resources = new Map();
let cached = new Map();

export async function loadCache() {
  cached = await cache.readAll();
  return cached;
}

/**
 * `valid(data)` says whether saved data has the shape this version draws. Saved data that does not
 * (from an older version, or damaged) is treated as missing and fetched again.
 */
export function define({ key, ttl, fetch, onDemand = false, valid = () => true }) {
  if (resources.has(key)) return resources.get(key).state;
  const saved = cached.get(key);
  const entry = saved && valid(saved.data) ? saved : null;
  resources.set(key, {
    key,
    valid,
    ttl: typeof ttl === 'function' ? ttl : () => ttl,
    fetch,
    users: onDemand ? 0 : 1, // refreshes while above zero
    running: null,
    nextTry: 0,
    failures: 0,
    listeners: new Set(),
    state: { data: entry?.data ?? null, fetchedAt: entry?.fetchedAt ?? 0, error: null, failedAt: 0 },
  });
  return resources.get(key).state;
}

export const getState = (key) => resources.get(key)?.state ?? { data: null, fetchedAt: 0, error: null, failedAt: 0 };

/** [key, state] for everything defined so far. */
export const allStates = () => [...resources].map(([key, r]) => [key, r.state]);

/** Calls fn(state) now and after every change. Returns an unsubscribe function. */
export function subscribe(key, fn) {
  const r = resources.get(key);
  r.listeners.add(fn);
  try { fn(r.state); } catch (err) { console.error(`[${key}]`, err); }
  return () => r.listeners.delete(fn);
}

/**
 * Like subscribe, for on-demand data: refreshes only while at least one page follows it.
 * Returns a function that stops following.
 */
export function follow(key, fn) {
  const r = resources.get(key);
  const stop = subscribe(key, fn);
  r.users += 1;
  refreshIfDue(r);
  return () => { stop(); r.users -= 1; };
}

const notify = (r) => r.listeners.forEach((fn) => {
  // One panel failing to draw must not stop the others.
  try { fn(r.state); } catch (err) { console.error(`[${r.key}]`, err); }
});

function adopt(r, entry) {
  if (entry.fetchedAt <= r.state.fetchedAt || !r.valid(entry.data)) return;
  r.state = { data: entry.data, fetchedAt: entry.fetchedAt, error: null, failedAt: 0 };
  r.failures = 0;
  r.nextTry = 0;
  cached.set(r.key, entry);
  notify(r);
}

/** Changes data in this tab between refreshes, for live prices. */
export function patch(key, change) {
  const r = resources.get(key);
  const data = r?.state.data && change(r.state.data);
  if (!data || data === r.state.data) return;
  r.state = { ...r.state, data };
  notify(r);
}

// Data that came back with some sources missing counts as fresh only for a short while.
const isFresh = (r) => r.state.fetchedAt > 0 && Date.now() - r.state.fetchedAt < (r.state.data?.failed?.length ? Math.min(RETRY_BASE, r.ttl(r.state)) : r.ttl(r.state));

async function run(r) {
  // If another tab is already fetching this, skip: its result arrives through storage.
  await navigator.locks.request(`ai-terminal:${r.key}`, { ifAvailable: true }, async (lock) => {
    if (!lock) {
      r.nextTry = Date.now() + TICK;
      return;
    }
    const stored = await cache.read(r.key);
    if (stored) adopt(r, stored);
    if (isFresh(r)) return;
    try {
      const data = await r.fetch(r.state.data);
      const entry = { data, fetchedAt: Date.now() };
      adopt(r, entry);
      await cache.write(r.key, entry).catch((err) => console.warn(`[${r.key}] not cached: ${err.message}`));
    } catch (err) {
      r.failures += 1;
      r.nextTry = Date.now() + Math.min((r.state.fetchedAt ? RETRY_BASE : RETRY_EMPTY) * 2 ** (r.failures - 1), RETRY_MAX);
      r.state = { ...r.state, error: err.message || String(err), failedAt: Date.now() };
      notify(r);
    }
  });
}

function refreshIfDue(r) {
  if (!r.users || r.running || document.hidden) return;
  if (Date.now() < r.nextTry || isFresh(r)) return;
  r.running = run(r)
    .catch((err) => console.error(`[${r.key}]`, err))
    .finally(() => {
      r.running = null;
      // The connection came back while this run was failing: try again now.
      if (r.retryAfterRun) { r.retryAfterRun = false; r.nextTry = 0; refreshIfDue(r); }
    });
}

const tick = () => resources.forEach(refreshIfDue);

export function start() {
  cache.onWrite((key, entry) => {
    const r = resources.get(key);
    if (r) adopt(r, entry);
    else cached.set(key, entry);
  });
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('online', () => {
    resources.forEach((r) => { r.nextTry = 0; r.retryAfterRun = Boolean(r.running); });
    tick();
  });
  setInterval(tick, TICK);
  tick();
}

/** Drops old on-demand entries (charts and company news) so storage stays small. */
export function prune(prefixes, maxAge) {
  const old = [...cached]
    .filter(([k, v]) => prefixes.some((p) => k.startsWith(p)) && Date.now() - v.fetchedAt > maxAge)
    .map(([k]) => k);
  if (old.length) cache.remove(old);
}
