// Small view choices (period, collapsed segments, chart range), kept in localStorage.
const KEY = 'prefs';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };

export const getPref = (name, fallback) => load()[name] ?? fallback;
export const setPref = (name, value) => localStorage.setItem(KEY, JSON.stringify({ ...load(), [name]: value }));
