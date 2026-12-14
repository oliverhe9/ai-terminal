// Thin layer over chrome.storage.local. Every entry is { data, fetchedAt }.
const PREFIX = 'cache:';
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
  const map = new Map();
  for (const [k, v] of Object.entries(all)) {
    if (k.startsWith(PREFIX) && v && v.fetchedAt) map.set(k.slice(PREFIX.length), v);
  }
  return map;
}

export async function read(key) {
  const k = PREFIX + key;
  return (await area.get(k))[k] ?? null;
}

export const write = (key, entry) => area.set({ [PREFIX + key]: entry });
export const remove = (keys) => area.remove(keys.map((k) => PREFIX + k));

/** Deletes everything the extension has saved here. */
export const clearAll = () => area.clear();

/** Calls fn(key, entry) when any tab writes an entry. */
export function onWrite(fn) {
  area.onChanged.addListener((changes) => {
    for (const [k, { newValue }] of Object.entries(changes)) {
      if (k.startsWith(PREFIX) && newValue) fn(k.slice(PREFIX.length), newValue);
    }
  });
}
