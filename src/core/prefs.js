// Small view choices (period, collapsed segments, chart range), kept in localStorage.
const KEY = 'prefs';
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return isObject(v) ? v : {}; } catch { return {}; } };

/** The saved value, or `fallback` if there is none or it is damaged (not the same kind of value). */
export function getPref(name, fallback) {
  const v = load()[name] ?? fallback;
  const damaged = fallback !== undefined && (typeof v !== typeof fallback || Array.isArray(v) !== Array.isArray(fallback));
  return damaged ? fallback : v;
}
export const setPref = (name, value) => localStorage.setItem(KEY, JSON.stringify({ ...load(), [name]: value }));
