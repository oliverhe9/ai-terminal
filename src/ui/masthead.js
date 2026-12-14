import { INDICES } from '../../config/companies.js';
import { STATUS_LABELS } from '../core/market.js';
import { subscribe } from '../core/scheduler.js';
import { currentStatus, quoteFor } from '../resources.js';
import { h } from '../lib/dom.js';
import { direction, formatPct, formatPrice } from '../lib/format.js';
import { go, goHome, onNavigate } from './router.js';

const TABS = [{ page: 'today', label: 'Home' }, { page: 'learn', label: 'Learn AI' }, { page: 'labs', label: 'AI labs' }, { page: 'library', label: 'Library' }];

export function setupMasthead() {
  document.getElementById('brand').addEventListener('click', goHome);
  const buttons = TABS.map((t) => h('button', { type: 'button', onclick: () => go({ page: t.page }) }, t.label));
  document.getElementById('tabs').append(...buttons);
  onNavigate((at) => buttons.forEach((b, i) => (TABS[i].page === at.page ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))));
}

export function setupIndices() {
  const root = document.getElementById('indices');
  const cells = INDICES.map((ix, i) => {
    const pct = h('span');
    const el = h('span', { class: i > 1 ? 'extra' : '' }, h('b', {}, ix.label), pct);
    root.append(el);
    return { ix, el, pct };
  });
  const market = h('span', { class: 'market' });
  root.append(market);
  const drawStatus = () => {
    const status = currentStatus();
    market.dataset.status = status;
    market.textContent = STATUS_LABELS[status];
  };
  drawStatus();
  setInterval(drawStatus, 5000);
  subscribe('quotes', () => cells.forEach(({ ix, el, pct }) => {
    const q = quoteFor(ix.ticker, '1D');
    pct.textContent = `${formatPrice(q.price)} ${formatPct(q.pct)}`;
    pct.className = ix.neutral ? '' : direction(q.pct);
    el.title = ix.about;
  }));
}
