// Owns every piece of remote data. The UI defines resources, subscribes to them and
// never fetches anything itself.
//
// A resource is { key, ttl, fetch }:
//   ttl    milliseconds, or a function (state) => milliseconds
//   fetch  async (previousData) => data. Throw only if nothing useful came back.
//
// Cached data is always shown, however old. The TTL only decides when to refetch.
import * as cache from './cache.js';

const TICK = 5_000;
const RETRY_BASE = 30_000;
const RETRY_MAX = 10 * 60_000;

const resources = new Map();
let cached = new Map();

export async function loadCache() {
  cached = await cache.readAll();
  return cached;
}

export function define({ key, ttl, fetch }) {
  if (resources.has(key)) return resources.get(key).state;
  const entry = cached.get(key);
  resources.set(key, {
    key,
    ttl: typeof ttl === 'function' ? ttl : () => ttl,
    fetch,
    active: true,
    running: null,
    nextTry: 0,
    failures: 0,
    listeners: new Set(),
    state: { data: entry?.data ?? null, fetchedAt: entry?.fetchedAt ?? 0, error: null, failedAt: 0 },
  });
  return resources.get(key).state;
}

export const getState = (key) => resources.get(key)?.state ?? { data: null, fetchedAt: 0, error: null, failedAt: 0 };

/** Calls fn(state) now and after every change. Returns an unsubscribe function. */
export function subscribe(key, fn) {
  const r = resources.get(key);
  r.listeners.add(fn);
  fn(r.state);
  return () => r.listeners.delete(fn);
}

/** Inactive resources keep their cached data but stop refreshing (closed detail views). */
export function setActive(key, active) {
  const r = resources.get(key);
  if (!r) return;
  r.active = active;
  if (active) refreshIfDue(r);
}

const notify = (r) => r.listeners.forEach((fn) => {
  // One panel failing to draw must not stop the others.
  try { fn(r.state); } catch (err) { console.error(`[${r.key}]`, err); }
});

function adopt(r, entry) {
  if (entry.fetchedAt <= r.state.fetchedAt) return;
  r.state = { data: entry.data, fetchedAt: entry.fetchedAt, error: null, failedAt: 0 };
  r.failures = 0;
  r.nextTry = 0;
  cached.set(r.key, entry);
  notify(r);
}

const isFresh = (r) => r.state.fetchedAt > 0 && Date.now() - r.state.fetchedAt < r.ttl(r.state);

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
      r.nextTry = Date.now() + Math.min(RETRY_BASE * 2 ** (r.failures - 1), RETRY_MAX);
      r.state = { ...r.state, error: err.message || String(err), failedAt: Date.now() };
      notify(r);
    }
  });
}

function refreshIfDue(r) {
  if (!r.active || r.running || document.hidden) return;
  if (Date.now() < r.nextTry || isFresh(r)) return;
  r.running = run(r)
    .catch((err) => console.error(`[${r.key}]`, err))
    .finally(() => { r.running = null; });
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
    resources.forEach((r) => { r.nextTry = 0; });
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
