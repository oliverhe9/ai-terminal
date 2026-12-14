// The parts of the frame that move: the typed greeting, the clock and the headline strip.
import { SETTINGS } from '../../config/settings.js';
import { mergeFeeds } from '../../providers/feeds.js';
import { streaming } from '../core/live.js';
import { STATUS_LABELS, newYork } from '../core/market.js';
import { getState, subscribe } from '../core/scheduler.js';
import { wireItems } from '../lib/breaking.js';
import { extLink, h } from '../lib/dom.js';
import { timeAgo } from '../lib/format.js';
import { currentStatus } from '../resources.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const greetingAt = (now = Date.now()) => SETTINGS.greetings.filter((g) => g.from <= newYork(now).minutes).at(-1).text;

/** Types text one letter at a time. Returns a function that stops it. */
function type(el, text, speed = 55) {
  if (still) { el.textContent = text; return () => {}; }
  let n = 0;
  el.textContent = '';
  el.classList.add('typing');
  const timer = setInterval(() => {
    el.textContent = text.slice(0, ++n);
    if (n >= text.length) { clearInterval(timer); setTimeout(() => el.classList.remove('typing'), 1800); }
  }, speed);
  return () => { clearInterval(timer); el.classList.remove('typing'); };
}

/** Types the greeting when the tab opens, and again if the time of day changes. */
export function setupGreeting() {
  const button = document.getElementById('brand');
  const words = h('span', { 'aria-hidden': 'true' });
  const room = h('span', { class: 'room', 'aria-hidden': 'true' }); // keeps the space, so nothing shifts
  button.replaceChildren(h('span', { class: 'typed' }, room, words));
  let shown = '';
  const draw = () => {
    const text = `${greetingAt()}, ${SETTINGS.name}`;
    if (text === shown) return;
    shown = text;
    room.textContent = text;
    button.setAttribute('aria-label', `${text}. Go to the home page`);
    type(words, text);
  };
  draw();
  setInterval(draw, 30_000);
}

const TIME = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', second: '2-digit' });

/** A ticking New York clock, the market's status, and whether prices are streaming. */
export function setupClock(root) {
  const time = h('span', { class: 'clock' });
  const market = h('span', { class: 'market' });
  root.append(time, market);
  const draw = () => {
    const status = currentStatus();
    const live = streaming() && status !== 'closed';
    time.textContent = `${TIME.format(Date.now())} ET`;
    market.dataset.status = status;
    market.classList.toggle('live', live);
    market.textContent = live ? `${STATUS_LABELS[status]}, live` : STATUS_LABELS[status];
    const q = getState('quotes');
    market.title = live ? 'Prices are streaming' : q.fetchedAt ? `Prices checked ${timeAgo(q.fetchedAt)} ago` : '';
  };
  draw();
  setInterval(draw, 1000);
}

const BREAKING_FOR = 60 * 60_000; // how long a major item keeps the BREAKING label
const SPEED = 55;                 // pixels a second

/** Headlines moving across the top. A major one stops the strip and is typed out. */
export function setupStrip() {
  const root = document.getElementById('strip');
  const tag = h('b', { class: 'strip-tag' }, 'Live');
  const track = h('div', { class: 'track' });
  const alert = h('div', { class: 'alert', role: 'status' });
  root.append(tag, h('div', { class: 'window' }, track), alert);
  let items = [];
  let drawn = '';
  let known = null; // links already seen in this tab
  let stopTyping = () => {};
  let alertTimer;

  const entry = (i) => extLink(i.url, { class: `wire${i.major && Date.now() - i.ts < BREAKING_FOR ? ' major' : ''}` },
    h('time', { 'data-ts': i.ts, 'data-short': 1 }, timeAgo(i.ts)), i.ticker && h('span', { class: 'tick' }, i.ticker), h('span', {}, i.title), h('i', {}, i.source));

  function draw() {
    const key = items.map((i) => i.url).join();
    if (key === drawn || !items.length) return;
    drawn = key;
    const once = () => h('div', { class: 'lap' }, items.map(entry));
    const second = once();
    second.setAttribute('aria-hidden', 'true'); // a copy, so the loop has no gap
    second.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; });
    track.replaceChildren(once(), second);
    track.style.animationDuration = `${track.scrollWidth / 2 / SPEED}s`;
  }

  function announce(item) {
    stopTyping();
    clearTimeout(alertTimer);
    const words = h('span');
    alert.replaceChildren(extLink(item.url, {}, item.ticker && h('span', { class: 'tick' }, item.ticker), words, h('i', {}, item.source)));
    root.classList.add('breaking');
    tag.textContent = 'Breaking';
    stopTyping = type(words, item.title, 22);
    alertTimer = setTimeout(() => { root.classList.remove('breaking'); tag.textContent = 'Live'; draw(); }, 45_000);
  }

  function update() {
    const stories = ['wire', 'news'].flatMap((k) => (getState(k).data ? mergeFeeds(getState(k).data, 2) : []));
    items = wireItems(stories, getState('watch').data);
    if (!items.length) return;
    // On opening, announce a major item from the last hour. After that, only new ones.
    const fresh = items.find((i) => i.major && Date.now() - i.ts < BREAKING_FOR && !known?.has(i.url));
    if (getState('wire').fetchedAt) known = new Set([...(known ?? []), ...items.map((i) => i.url)]);
    if (fresh) announce(fresh);
    if (!drawn || still) draw();
  }
  track.addEventListener('animationiteration', draw); // swap headlines between laps, never mid-read
  for (const key of ['wire', 'news', 'watch']) subscribe(key, update);
}
