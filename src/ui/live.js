// The typed greeting and the clock in the top bar.
import { EDITION } from '../../config/edition.js';
import { SETTINGS } from '../../config/settings.js';
import { streaming } from '../core/live.js';
import { getPref } from '../core/prefs.js';
import { STATUS_LABELS, here, newYork } from '../core/market.js';
import { getState } from '../core/scheduler.js';
import { h } from '../lib/dom.js';
import { timeAgo } from '../lib/format.js';
import { currentStatus } from '../resources.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const greetingAt = (now = Date.now()) => (EDITION.store
  ? SETTINGS.greetings.filter((g) => !g.personal && g.from <= here(now).minutes)
  : SETTINGS.greetings.filter((g) => g.from <= newYork(now).minutes)).at(-1).text;

/** Types text one letter at a time. */
function type(el, text, speed = 55) {
  if (still) { el.textContent = text; return; }
  let n = 0;
  el.textContent = '';
  el.classList.add('typing');
  const timer = setInterval(() => {
    el.textContent = text.slice(0, ++n);
    if (n >= text.length) { clearInterval(timer); setTimeout(() => el.classList.remove('typing'), 1800); }
  }, speed);
}

/** Types the greeting when the tab opens, and again if the time of day changes. */
export function setupGreeting() {
  const button = document.getElementById('brand');
  const words = h('span', { 'aria-hidden': 'true' });
  const room = h('span', { class: 'room', 'aria-hidden': 'true' }); // keeps the space, so nothing shifts
  button.replaceChildren(h('span', { class: 'typed' }, room, words));
  let shown = '';
  const draw = () => {
    const name = getPref('name', EDITION.name);
    const text = name ? `${greetingAt()}, ${name}` : greetingAt();
    if (text === shown) return;
    shown = text;
    room.textContent = text;
    button.setAttribute('aria-label', `${text}. Go to the home page`);
    type(words, text);
  };
  draw();
  addEventListener('name-changed', draw);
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
    market.title = !EDITION.prices ? 'New York Stock Exchange hours' : live ? 'Prices are streaming' : q.fetchedAt ? `Prices checked ${timeAgo(q.fetchedAt)} ago` : '';
  };
  draw();
  setInterval(draw, 1000);
}
