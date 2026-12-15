// Thin layer over chrome.storage.local. Every entry is { data, fetchedAt }.
const PREFIX = 'cache:';
// Raise when a resource's data changes shape: saved entries in the old shape are then dropped.
const FORMAT = 2;
const FORMAT_KEY = 'cache-format';
/** A saved entry in this version's format: a time, and data that is a plain object or a list. */
export const isEntry = (v) => v !== null && typeof v === 'object' && v.v === FORMAT && v.fetchedAt > 0 && v.data !== null && typeof v.data === 'object';
const area = chrome.storage.local;

/** Reads every cached entry in one call. Returns a Map of key -> { data, fetchedAt }. */
export async function readAll() {
  const all = await area.get(null);
  // Stories saved by versions before 3.4 link to Google News. Remove them once.
  if (!localStorage.getItem('no-google')) {
    const old = Object.keys(all).filter((k) => JSON.stringify(all[k]).includes('news.google.com'));
    if (old.length) await area.remove(old);
    for (const k of old) delete all[k];
    localStorage.setItem('no-google', '1');
  }
  // A new data format makes saved entries unreadable, so they are dropped and fetched again.
  if (all[FORMAT_KEY] !== FORMAT) {
    const stale = Object.keys(all).filter((k) => k.startsWith(PREFIX));
    if (stale.length) await area.remove(stale);
    await area.set({ [FORMAT_KEY]: FORMAT });
    return new Map();
  }
  const map = new Map();
  for (const [k, v] of Object.entries(all)) {
    if (k.startsWith(PREFIX) && isEntry(v)) map.set(k.slice(PREFIX.length), v);
  }
  return map;
}

export async function read(key) {
  const k = PREFIX + key;
  const entry = (await area.get(k))[k];
  return isEntry(entry) ? entry : null;
}

export const write = (key, entry) => area.set({ [PREFIX + key]: { ...entry, v: FORMAT } });
export const remove = (keys) => area.remove(keys.map((k) => PREFIX + k));

/** Deletes everything the extension has saved here. */
export const clearAll = () => area.clear();

/** Calls fn(key, entry) when any tab writes an entry. */
export function onWrite(fn) {
  area.onChanged.addListener((changes) => {
    for (const [k, { newValue }] of Object.entries(changes)) {
      if (k.startsWith(PREFIX) && isEntry(newValue)) fn(k.slice(PREFIX.length), newValue);
    }
  });
}
