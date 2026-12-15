// The companies the reader chose to follow, in the public version. Kept in localStorage.
import { getPref, setPref } from './prefs.js';

export const followed = () => getPref('follow', []);
export function toggleFollow(ticker) {
  const now = followed();
  setPref('follow', now.includes(ticker) ? now.filter((t) => t !== ticker) : [...now, ticker]);
  dispatchEvent(new Event('follow-changed'));
}
/** Calls fn now and whenever the choice changes. */
export function onFollow(fn) {
  fn();
  addEventListener('follow-changed', fn);
  addEventListener('storage', (e) => { if (e.key === 'prefs' && e.oldValue !== e.newValue) fn(); }); // another tab
}
