import { SETTINGS } from '../../config/settings.js';
import { INDICES } from '../../config/companies.js';
import { STATUS_LABELS } from '../core/market.js';
import { subscribe } from '../core/scheduler.js';
import { currentStatus, quoteFor } from '../resources.js';
import { h } from '../lib/dom.js';
import { direction, formatPct, formatPrice } from '../lib/format.js';
import { flash } from './parts.js';

export function setupSearch() {
  const form = document.getElementById('search');
  const input = document.getElementById('q');
  input.focus();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (text) chrome.search.query({ text, disposition: 'CURRENT_TAB' });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input, textarea')) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
}

export function setupClocks() {
  const root = document.getElementById('clocks');
  const market = document.getElementById('market');
  const clocks = SETTINGS.clocks.map(({ label, zone }) => {
    const time = h('time');
    root.append(h('div', { class: 'clock', title: zone.replace('_', ' ') }, time, label));
    const format = new Intl.DateTimeFormat('en-CA', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    return () => { time.textContent = format.format(); };
  });
  const draw = () => {
    clocks.forEach((c) => c());
    const status = currentStatus();
    market.dataset.status = status;
    market.textContent = STATUS_LABELS[status];
    market.title = 'US stock market';
  };
  draw();
  setInterval(draw, 1000);
}

export function setupStrip() {
  const root = document.getElementById('strip');
  const cells = INDICES.map((ix) => {
    const px = h('span', { class: 'px' }, '—');
    const pct = h('span', { class: 'pct flat' }, '—');
    root.append(h('div', { class: 'tick', title: ix.about }, h('b', {}, ix.label), px, pct));
    return { ix, px, pct, last: NaN };
  });
  subscribe('quotes', () => {
    for (const c of cells) {
      const q = quoteFor(c.ix.ticker, '1D');
      c.px.textContent = formatPrice(q.price);
      c.pct.textContent = formatPct(q.pct);
      c.pct.className = `pct ${direction(q.pct)}`;
      flash(c.px, c.last, q.price);
      c.last = q.price;
    }
  });
}
