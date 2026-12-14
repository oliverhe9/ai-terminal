import { LABS } from '../../../config/companies.js';
import { FEED_LIMITS } from '../../../config/sources.js';
import { mergeFeeds } from '../../../providers/feeds.js';
import { subscribe } from '../../core/scheduler.js';
import { h } from '../../lib/dom.js';
import { age, createBlock, expandable, story } from '../parts.js';
import { openLab } from './today.js';

export function labsPage() {
  const tracker = createBlock({ title: 'What people are saying about each lab' });
  subscribe('labNews', (state) => {
    tracker.setStatus(state);
    if (!state.data) return;
    const rows = LABS.map(({ id, name, ticker }) => ({ id, name, ticker, items: state.data.labs[id]?.slice(0, 2) ?? [] }));
    tracker.draw(rows, () => rows.map((r) => h('button', { class: 'lab-row', type: 'button', onclick: () => openLab(r) },
      h('strong', {}, r.name), h('span', { class: 'quiet' }, r.ticker ? ` ${r.ticker}` : ' private company'),
      r.items.map((i) => h('span', { class: 'headline' }, i.title, ' ', h('span', { class: 'quiet by' }, i.source, ', ', age(i.ts)))),
      !r.items.length && h('span', { class: 'headline quiet' }, 'No recent headlines'))));
  });

  const posts = createBlock({ title: 'Straight from the labs', note: 'Their own announcements' });
  subscribe('labPosts', (state) => {
    posts.setStatus(state);
    if (!state.data) return;
    const items = mergeFeeds(state.data, FEED_LIMITS.labMaxAgeDays);
    posts.draw(items, () => expandable(items, (i) => story(i), 16));
  });
  return h('div', { class: 'view halves' }, posts.el, tracker.el);
}
