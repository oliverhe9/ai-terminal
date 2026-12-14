// Pieces shared by every page.
import { extLink, h, svg } from '../lib/dom.js';
import { timeAgo } from '../lib/format.js';
import { isNew } from '../core/visits.js';

const ago = (ts, now) => {
  const t = timeAgo(ts, now);
  return t === 'now' ? 'just now' : `${t} ago`;
};

/** A "3h ago" label. refreshAges() keeps all of them current. */
export const age = (ts) => h('time', { 'data-ts': ts, title: new Date(ts).toLocaleString() }, ago(ts));

export function refreshAges() {
  const now = Date.now();
  for (const el of document.querySelectorAll('[data-ts]')) el.textContent = (el.dataset.before ?? '') + ago(+el.dataset.ts, now);
}

/** A row of mutually exclusive text buttons. `options` is [{ id, label }]. */
export function choice(label, options, selected, onPick) {
  const buttons = options.map((o) => h('button', {
    type: 'button', 'data-id': o.id, 'aria-pressed': String(o.id === selected),
    onclick: () => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === o.id)));
      onPick(o.id);
    },
  }, o.label));
  return h('div', { class: 'pick', role: 'group', 'aria-label': label }, buttons);
}

/** Says when data is out of date. Takes one or more resource states. */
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
    el.dataset.before = 'Out of date, last updated ';
    el.textContent = el.dataset.before + ago(broken.fetchedAt);
    el.title = `The last refresh failed (${broken.error}). Trying again automatically.`;
  } else if (dead) {
    el.classList.add('stale');
    el.textContent = 'Can’t load this right now. Trying again.';
    el.title = dead.error;
  } else if (down.length) {
    el.textContent = `${down.length} source${down.length > 1 ? 's' : ''} not responding`;
    el.title = `${down.join(', ')}. Showing their last known items.`;
  }
}

/** A titled section of a page. */
export function createBlock({ title, note, tools, waiting = 'Loading…' }) {
  const status = h('span', { class: 'status' });
  const noteEl = h('span', { class: 'note' }, note);
  const body = h('div', {}, h('p', { class: 'empty' }, waiting));
  const el = h('section', { class: 'block', 'aria-label': title },
    h('div', { class: 'head' }, h('h2', {}, title), noteEl, status, tools && h('div', { class: 'push' }, tools)), body);
  let drawn = '';
  return {
    el, body,
    setNote: (text) => { noteEl.textContent = text; },
    setStatus: (...states) => renderStatus(status, ...states),
    /** Redraws only if `data` changed, so reading is never interrupted. */
    draw(data, build) {
      const signature = JSON.stringify(data);
      if (signature === drawn) return;
      drawn = signature;
      body.replaceChildren(...[build(data)].flat().filter(Boolean));
    },
  };
}

const dot = (item) => isNew(item) && h('span', { class: 'new-dot', title: 'New since your last visit' });

function byline(item) {
  const n = item.also?.length ?? 0;
  return h('div', { class: 'by' }, dot(item), item.source, ' · ', age(item.ts),
    n > 0 && h('span', { title: item.also.map((a) => a.source).join(', ') }, ` · also in ${n === 1 ? item.also[0].source : `${n} other outlets`}`));
}

/** One article. `lead` makes it the big one at the top. */
export const story = (item, { lead = false, summary = true } = {}) => extLink(item.url, { class: lead ? 'lead-story' : 'story' },
  h('div', { class: 'headline' }, item.title), summary && item.summary && h('p', {}, item.summary), byline(item));

/** A list that starts short and can be expanded. */
export function expandable(items, row, first = 10) {
  if (items.length <= first) return items.map(row);
  const button = h('button', { class: 'more', type: 'button', onclick: () => button.replaceWith(...items.slice(first).map(row)) }, `Show ${items.length - first} more`);
  return [...items.slice(0, first).map(row), button];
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
