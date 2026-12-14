import { EDITION } from '../../config/edition.js';
import { INDICES } from '../../config/companies.js';
import { subscribe } from '../core/scheduler.js';
import { quoteFor } from '../resources.js';
import { h } from '../lib/dom.js';
import { direction, formatPct, formatPrice } from '../lib/format.js';
import { setupClock } from './live.js';
import { go, goHome, onNavigate } from './router.js';

const TABS = [{ page: 'today', label: 'Home' }, { page: 'learn', label: 'Learn AI' }, { page: 'labs', label: 'AI labs' }, { page: 'library', label: 'Library' },
  ...(EDITION.store ? [{ page: 'settings', label: 'Settings' }] : [])];

export function setupMasthead() {
  document.getElementById('brand').addEventListener('click', goHome);
  const buttons = TABS.map((t) => h('button', { type: 'button', onclick: () => go({ page: t.page }) }, t.label));
  document.getElementById('tabs').append(...buttons);
  onNavigate((at) => buttons.forEach((b, i) => (TABS[i].page === at.page ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))));
}

export function setupIndices() {
  const root = document.getElementById('indices');
  const cells = (EDITION.prices ? INDICES : []).map((ix, i) => {
    const pct = h('span');
    const el = h('span', { class: i > 1 ? 'extra' : '' }, h('b', {}, ix.label), pct);
    root.append(el);
    return { ix, el, pct };
  });
  setupClock(root);
  subscribe('quotes', () => cells.forEach(({ ix, el, pct }) => {
    const q = quoteFor(ix.ticker, '1D');
    pct.textContent = `${formatPrice(q.price)} ${formatPct(q.pct)}`;
    pct.className = ix.neutral ? '' : direction(q.pct);
    el.title = ix.about;
  }));
}
