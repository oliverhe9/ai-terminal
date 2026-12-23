// Pieces shared by every page.
import { EDITION } from '../../config/edition.js';
import { extLink, h, svg } from '../lib/dom.js';
import { timeAgo } from '../lib/format.js';
import { here, newYork } from '../core/market.js';
import { isNew } from '../core/visits.js';
import { isMajor } from '../lib/breaking.js';
import { isMine } from '../lib/rank.js';
import { getPref, setPref } from '../core/prefs.js';

const clockTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: EDITION.store ? undefined : 'America/New_York' });
/** The day headings follow New York, or the reader's own time zone in the public version. */
export const dayKey = (ts) => (EDITION.store ? here(ts) : newYork(ts)).date;
const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });

const shortDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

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

/** Shown with everything the AI wrote, in the public version. */
export const aiNote = (before = '') => EDITION.store && h('p', { class: 'ai-note' }, before, 'Written by AI from public sources. It can be wrong. Not investment advice.');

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

/** Shown until a panel's first data arrives. */
const skeleton = () => h('div', { class: 'skeleton', role: 'status', 'aria-label': 'Loading' }, Array.from({ length: 6 }, () => h('span')));

/**
 * A panel: a title bar and a body that scrolls. `area` names its place in the page grid.
 * Several can share one frame; see tabbed().
 */
export function createBlock({ title, note, tools, area = '', waiting }) {
  const status = h('span', { class: 'status' });
  const noteEl = h('span', { class: 'note' }, note);
  const body = h('div', { class: 'body' }, waiting ? h('p', { class: 'empty' }, waiting) : skeleton());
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
    setStatus: (...states) => {
      renderStatus(status, ...states);
      // Nothing has ever loaded and the sources fail: say so instead of loading forever.
      if (body.querySelector('.skeleton') && states.every((s) => !s.data) && states.some((s) => s.error)) {
        body.replaceChildren(h('p', { class: 'empty', role: 'status' }, navigator.onLine ? 'This could not be loaded. The source did not answer as expected. Trying again automatically.' : 'This could not be loaded. You seem to be offline. Trying again automatically.'));
      }
    },
    /** Redraws only if `data` changed, so reading is never interrupted. */
    draw(data, build) {
      const signature = JSON.stringify(data);
      if (signature === drawn) return;
      const before = new Set([...body.querySelectorAll('a.row')].map((a) => a.href));
      drawn = signature;
      body.replaceChildren(...[build(data)].flat(Infinity).filter(Boolean));
      // A panel with nothing to tab to must still be scrollable from the keyboard.
      if (body.querySelector('a, button, input, textarea, summary, [tabindex]')) body.removeAttribute('tabindex'); else body.tabIndex = 0;
      if (before.size) for (const a of body.querySelectorAll('a.row')) if (!before.has(a.href)) a.classList.add('arrived');
    },
  };
}

let frames = 0;
/** One panel frame holding several blocks as tabs. Returns { el, show(index) }. */
export function tabbed(blocks, { area = '', label = blocks[0].title, first = 0, remember = '' } = {}) {
  const id = `panel-${++frames}`;
  const tabs = blocks.map((b, i) => h('button', { class: 'tab', type: 'button', role: 'tab', id: `${id}-tab-${i}`, 'aria-controls': `${id}-${i}`, onclick: () => show(i) }, b.title));
  blocks.forEach((b, i) => {
    for (const [k, v] of Object.entries({ id: `${id}-${i}`, role: 'tabpanel', 'aria-labelledby': `${id}-tab-${i}` })) b.body.setAttribute(k, v);
  });
  function show(at) {
    blocks.forEach((b, i) => {
      tabs[i].setAttribute('aria-selected', String(i === at));
      tabs[i].tabIndex = i === at ? 0 : -1; // Tab enters the row once; the arrow keys move along it
      b.body.hidden = b.extras.hidden = i !== at;
    });
    if (remember) setPref(`tab:${remember}`, at);
    blocks[at].onShow?.();
  }
  const list = h('div', { class: 'tablist', role: 'tablist', 'aria-label': label, onkeydown: (e) => {
    const from = tabs.indexOf(e.target);
    const to = { ArrowRight: from + 1, ArrowLeft: from - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (from < 0 || to === undefined) return;
    e.preventDefault();
    const at = (to + tabs.length) % tabs.length;
    show(at);
    tabs[at].focus();
  } }, tabs);
  const saved = remember ? getPref(`tab:${remember}`, first) : first;
  show(Number.isInteger(saved) && saved >= 0 && saved < blocks.length ? saved : first);
  const el = h('section', { class: `panel ${area}`, 'aria-label': label },
    h('header', { class: 'bar' }, list, blocks.map((b) => b.extras)), blocks.map((b) => b.body));
  return { el, show };
}

/**
 * One article as a row: when and where in the margin, the headline beside it. `extra` goes
 * before the headline. `clock` shows the time of day, for lists that have day headings.
 */
export function story(item, { summary = false, extra = null, clock = false } = {}) {
  const n = item.also?.length ?? 0;
  const when = { class: 'time', title: item.dateOnly ? `${dayName.format(item.ts)}. The outlet does not say what time it first came out.` : new Date(item.ts).toLocaleString() };
  return extLink(item.url, { class: `row${isNew(item) ? ' new' : ''}${isMine(item.source) ? ' mine' : ''}${clock && (n || isMajor(item)) ? ' big' : ''}` },
    h('div', { class: 'when' },
      clock ? h('time', when, item.dateOnly ? '' : clockTime.format(item.ts)) : item.dateOnly ? h('time', when, shortDay.format(item.ts)) : h('time', { ...when, 'data-ts': item.ts, 'data-short': 1 }, timeAgo(item.ts)),
      h('i', { title: [item.source, ...(item.also ?? []).map((x) => x.source)].join(', ') }, item.source.replace(/\.com$/, ''), n > 0 && ` +${n}`)),
    h('div', {}, extra, h('span', { class: 'headline' }, item.title), summary && item.summary && h('p', {}, item.summary)));
}

/** The day of an article. Some sources give a date without a time. */
const dayOf = (item) => (item.dateOnly ? new Date(item.ts).toISOString().slice(0, 10) : dayKey(item.ts));

/** Articles newest first, under a heading for each New York day. */
export function timeline(items, options = () => ({}), first = 40) {
  const today = dayKey(Date.now());
  const yesterday = dayKey(Date.now() - 86_400_000);
  const rows = (list, before) => list.flatMap((item, i) => {
    const day = dayOf(item);
    const last = i ? list[i - 1] : before;
    const name = day === today ? 'Today' : day === yesterday ? 'Yesterday' : dayName.format(Date.parse(day));
    return [(!last || dayOf(last) !== day) && h('h3', { class: 'day' }, name), story(item, { clock: true, ...options(item) })];
  });
  const sorted = [...items].sort((a, b) => dayOf(b).localeCompare(dayOf(a)) || b.ts - a.ts);
  if (sorted.length <= first) return rows(sorted);
  const button = h('button', { class: 'more', type: 'button', onclick: () => reveal(button, rows(sorted.slice(first), sorted[first - 1]).filter(Boolean)) }, `Show ${sorted.length - first} more`);
  return [rows(sorted.slice(0, first)), button];
}

/** Puts the rest of a list where its button was, and moves focus to the first new row. */
function reveal(button, added) {
  button.replaceWith(...added);
  const first = added.find((el) => el.matches('a, button')) ?? added[0];
  if (!first) return;
  if (!first.matches('a, button')) first.tabIndex = -1;
  first.focus();
}

/** A list that starts short and can be expanded. */
export function expandable(items, row, first = 10) {
  if (items.length <= first) return items.map(row);
  const button = h('button', { class: 'more', type: 'button', onclick: () => reveal(button, items.slice(first).map(row)) }, `Show ${items.length - first} more`);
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
