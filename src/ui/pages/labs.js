import { LABS } from '../../../config/companies.js';
import { FEED_LIMITS } from '../../../config/sources.js';
import { mergeFeeds } from '../../../providers/feeds.js';
import { subscribe } from '../../core/scheduler.js';
import { h } from '../../lib/dom.js';
import { createBlock, expandable, story } from '../parts.js';
import { openLab } from './today.js';

/** The labs' own posts, then press coverage grouped by lab in two columns. */
export function labsPage() {
  const posts = createBlock({ title: 'Official announcements' });
  subscribe('labPosts', (state) => {
    posts.setStatus(state);
    if (!state.data) return;
    const items = mergeFeeds(state.data, FEED_LIMITS.labMaxAgeDays);
    posts.draw(items, () => expandable(items, (i) => story(i), 40));
  });
  const half = Math.ceil(LABS.length / 2);
  const columns = [LABS.slice(0, half), LABS.slice(half)].map((labs, n) => {
    const block = createBlock({ title: n ? 'Press coverage, continued' : 'Press coverage by lab' });
    subscribe('labNews', (state) => {
      block.setStatus(state);
      if (!state.data) return;
      const rows = labs.map(({ id, name, ticker }) => ({ id, name, ticker, items: state.data.labs[id]?.slice(0, 5) ?? [] }));
      block.draw(rows, () => rows.flatMap((r) => [
        h('button', { class: 'more lab-head', type: 'button', onclick: () => openLab(r) }, h('b', { class: 'tick' }, r.name), ` ${r.ticker ?? 'private'}`),
        ...(r.items.length ? r.items.map((i) => story(i)) : [h('p', { class: 'empty' }, 'No recent headlines')])]));
    });
    return block.el;
  });
  return h('div', { class: 'grid thirds' }, posts.el, columns);
}
