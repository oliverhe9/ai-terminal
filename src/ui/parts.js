// Pieces shared by every panel.
import { h, extLink, svg } from '../lib/dom.js';
import { timeAgo } from '../lib/format.js';
import { isNew } from '../core/visits.js';

/** A time-ago label. refreshAges() keeps all of them current. */
export const age = (ts) => h('time', { class: 'age', 'data-ts': ts, title: new Date(ts).toLocaleString() }, timeAgo(ts));

export function refreshAges() {
  const now = Date.now();
  for (const el of document.querySelectorAll('[data-ts]')) {
    el.textContent = (el.dataset.format ?? '{}').replace('{}', timeAgo(+el.dataset.ts, now));
  }
}

/** A row of mutually exclusive buttons. `options` is [{ id, label }]. */
export function choice(className, label, options, selected, onPick) {
  const buttons = options.map((o) => h('button', {
    type: 'button', 'data-id': o.id, 'aria-pressed': String(o.id === selected),
    onclick: () => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === o.id)));
      onPick(o.id);
    },
  }, o.label));
  return h('div', { class: className, role: 'group', 'aria-label': label }, buttons);
}

/** Shows how current a panel is. Takes one or more resource states. */
export function renderStatus(el, ...states) {
  const broken = states.find((s) => s.error && s.fetchedAt);
  const dead = states.find((s) => s.error && !s.fetchedAt);
  const down = states.flatMap((s) => s.data?.failed ?? []);
  delete el.dataset.ts;
  el.className = 'status';
  el.title = '';
  el.textContent = '';
  if (broken) {
    el.classList.add('stale');
    el.dataset.ts = broken.fetchedAt;
    el.dataset.format = 'stale · updated {} ago';
    el.textContent = `stale · updated ${timeAgo(broken.fetchedAt)} ago`;
    el.title = `Last refresh failed: ${broken.error}. Retrying automatically.`;
  } else if (dead) {
    el.classList.add('stale');
    el.textContent = 'unavailable · retrying';
    el.title = dead.error;
  } else if (down.length) {
    el.textContent = `${down.length} source${down.length > 1 ? 's' : ''} down`;
    el.title = `Not responding: ${down.join(', ')}. Showing their last known items.`;
  }
}

const WIDTHS = [72, 88, 64, 80, 58, 76, 90, 68];
export const skeleton = (n = 8) => Array.from({ length: n }, (_, i) => h('div', { class: 'skeleton', '--w': `${WIDTHS[i % WIDTHS.length]}%` }));

export function createPanel({ id, title, tools }) {
  const count = h('span', { class: 'new-count', hidden: true });
  const status = h('span', { class: 'status' });
  const body = h('div', { class: 'panel-body' }, skeleton());
  const heading = h('h2', {}, title);
  const head = h('div', { class: 'panel-head' }, heading, count, h('span', { class: 'spacer' }), status, tools);
  const el = h('section', { class: 'panel', id: id && `panel-${id}`, 'aria-label': title }, head, body);
  let drawn = '';
  return {
    el, head, body, heading,
    setStatus: (...states) => renderStatus(status, ...states),
    setNew(n) {
      count.hidden = !n;
      count.textContent = `${n} new`;
      count.title = 'Since your last visit';
    },
    /** Redraws only if `items` changed, and keeps the scroll position. */
    setRows(items, row, emptyText, resetScroll = false) {
      const signature = JSON.stringify(items);
      if (signature === drawn) return;
      drawn = signature;
      const top = resetScroll ? 0 : body.scrollTop;
      body.replaceChildren(...(items.length ? items.map(row) : [h('p', { class: 'empty' }, emptyText)]));
      body.scrollTop = top;
    },
  };
}

/** A standard headline row. `lead` is an optional bold label shown before the title. */
export function newsRow(item, { lead, source = true } = {}) {
  const also = item.also?.length;
  return extLink(item.url, { class: `item${isNew(item) ? ' is-new' : ''}`, title: item.title },
    age(item.ts),
    lead && h('span', { class: 'lead' }, lead),
    h('span', { class: 'title' }, item.title),
    also > 0 && h('span', { class: 'also', title: `Also covered by ${item.also.map((a) => a.source).join(', ')}` }, `+${also} source${also > 1 ? 's' : ''}`),
    source && h('span', { class: 'src' }, item.source));
}

export function sparkline(values) {
  const el = svg('svg', { class: 'spark', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  if (values.length > 1) {
    const min = Math.min(...values);
    const span = Math.max(...values) - min || 1;
    const d = values.map((v, i) => `${i ? 'L' : 'M'}${(i / (values.length - 1) * 100).toFixed(1)} ${(95 - (v - min) / span * 90).toFixed(1)}`).join('');
    el.append(svg('path', { d }));
  }
  return el;
}

/** Briefly colors a price after it changes. */
export function flash(el, before, after) {
  if (!Number.isFinite(before) || !Number.isFinite(after) || before === after) return;
  el.classList.remove('flash-up', 'flash-down');
  void el.offsetWidth; // restarts the animation
  el.classList.add(after > before ? 'flash-up' : 'flash-down');
}
