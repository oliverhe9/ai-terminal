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
  for (const el of document.querySelectorAll('[data-ts]')) el.textContent = el.dataset.short ? timeAgo(+el.dataset.ts, now) : (el.dataset.before ?? '') + ago(+el.dataset.ts, now);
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
    el.dataset.before = 'STALE, updated ';
    el.textContent = el.dataset.before + ago(broken.fetchedAt);
    el.title = `The last refresh failed (${broken.error}). Trying again automatically.`;
  } else if (dead) {
    el.classList.add('stale');
    el.textContent = 'Source busy, retrying';
    el.title = dead.error;
  } else if (down.length) {
    el.textContent = `${down.length} source${down.length > 1 ? 's' : ''} down`;
    el.title = `${down.join(', ')}. Showing their last known items.`;
  }
}

/**
 * A panel: a title bar and a body that scrolls. `area` names its place in the page grid.
 * Several can share one frame; see tabbed().
 */
export function createBlock({ title, note, tools, area = '', waiting = 'Loading…' }) {
  const status = h('span', { class: 'status' });
  const noteEl = h('span', { class: 'note' }, note);
  const body = h('div', { class: 'body' }, h('p', { class: 'empty' }, waiting));
  const extras = h('div', { class: 'push' }, status, tools);
  let drawn = '';
  return {
    title, body, noteEl, extras,
    /** The panel on its own. Built on first use, since tabbed() may take the pieces instead. */
    get el() {
      this.frame ??= h('section', { class: `panel ${area}`, 'aria-label': title }, h('header', { class: 'bar' }, h('h2', {}, title), noteEl, extras), body);
      return this.frame;
    },
    setNote: (text) => { noteEl.textContent = text; },
    setStatus: (...states) => renderStatus(status, ...states),
    /** Redraws only if `data` changed, so reading is never interrupted. */
    draw(data, build) {
      const signature = JSON.stringify(data);
      if (signature === drawn) return;
      const before = new Set([...body.querySelectorAll('a.row')].map((a) => a.href));
      drawn = signature;
      body.replaceChildren(...[build(data)].flat(Infinity).filter(Boolean));
      if (before.size) for (const a of body.querySelectorAll('a.row')) if (!before.has(a.href)) a.classList.add('arrived');
    },
  };
}

/** One panel frame holding several blocks as tabs. Returns { el, show(index) }. */
export function tabbed(blocks, { area = '', label = blocks[0].title, first = 0 } = {}) {
  const tabs = blocks.map((b, i) => h('button', { class: 'tab', type: 'button', role: 'tab', onclick: () => show(i) }, b.title));
  function show(at) {
    blocks.forEach((b, i) => {
      tabs[i].setAttribute('aria-selected', String(i === at));
      b.body.hidden = b.extras.hidden = i !== at;
    });
  }
  show(first);
  const el = h('section', { class: `panel ${area}`, 'aria-label': label },
    h('header', { class: 'bar', role: 'tablist' }, tabs, blocks.map((b) => b.extras)), blocks.map((b) => b.body));
  return { el, show };
}

/** One article as a row: age, headline, outlet. `extra` goes before the headline. */
export function story(item, { summary = false, extra = null } = {}) {
  const n = item.also?.length ?? 0;
  return extLink(item.url, { class: `row${isNew(item) ? ' new' : ''}` },
    h('time', { class: 'time', 'data-ts': item.ts, 'data-short': 1, title: new Date(item.ts).toLocaleString() }, timeAgo(item.ts)),
    h('div', {}, extra, h('span', { class: 'headline' }, item.title), ' ',
      h('i', { title: n ? item.also.map((x) => x.source).join(', ') : null }, item.source, n > 0 && ` +${n}`),
      summary && item.summary && h('p', {}, item.summary)));
}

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
