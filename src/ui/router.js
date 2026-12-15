// Moves between pages, with working browser Back and Forward buttons.
// The address never changes, so Chrome keeps the address bar empty on a new tab.
const HOME = { page: 'today' };
const listeners = new Set();

const current = () => (history.state?.page ? history.state : HOME);
const emit = () => listeners.forEach((fn) => fn(current()));

export function go(to) {
  const at = current();
  if (at.page === to.page && at.id === to.id) { emit(); return; }
  history.pushState(to, '');
  emit();
}
export const goHome = () => go(HOME);

/** Calls fn({ page, id }) now and after every move. */
export function onNavigate(fn) {
  listeners.add(fn);
  fn(current());
}
addEventListener('popstate', emit);
