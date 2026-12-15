import { EDITION } from '../../../config/edition.js';
import { LABS } from '../../../config/companies.js';
import { FEED_LIMITS } from '../../../config/sources.js';
import { mergeFeeds } from '../../../providers/feeds.js';
import { subscribe } from '../../core/scheduler.js';
import { h } from '../../lib/dom.js';
import { createBlock, expandable, story } from '../parts.js';
import { openLab } from './today.js';

/** For the public version: what others wrote about each lab. Labs nobody mentioned share one line. */
function mentions() {
  const blocks = ['In the news, by lab', 'In the news, continued'].map((title) => createBlock({ title }));
  subscribe('labNews', (state) => {
    blocks.forEach((b) => b.setStatus(state));
    if (!state.data) return;
    const all = LABS.map((lab) => ({ ...lab, match: null, items: (state.data.labs[lab.id] ?? []).filter((i) => !lab.name.includes(i.source)).slice(0, 6) }));
    const named = all.filter((r) => r.items.length);
    const quiet = all.filter((r) => !r.items.length);
    let left = 0;
    const total = named.reduce((n, r) => n + r.items.length + 1, 0);
    const first = named.filter((r) => { const here = left < total / 2; left += r.items.length + 1; return here; });
    [first, named.slice(first.length)].forEach((rows, n) => blocks[n].draw([rows, n && quiet], () => [
      !n && !rows.length && h('p', { class: 'empty' }, 'No headlines about the labs have loaded yet.'),
      ...rows.flatMap((r) => [h('button', { class: 'more lab-head', type: 'button', onclick: () => openLab(r) }, h('b', { class: 'tick' }, r.name), ` ${r.ticker ?? 'private'}`), ...r.items.map((i) => story(i))]),
      n > 0 && quiet.length > 0 && h('p', { class: 'empty' }, named.length ? `No recent mentions: ${quiet.map((r) => r.name).join(', ')}.` : 'Each lab’s headlines appear here once the news has loaded.')]));
  });
  return blocks.map((b) => b.el);
}

/** The labs' own posts, then press coverage grouped by lab in two columns. */
export function labsPage() {
  const posts = createBlock({ title: 'Official announcements' });
  subscribe('labPosts', (state) => {
    posts.setStatus(state);
    if (!state.data) return;
    const items = mergeFeeds(state.data, FEED_LIMITS.labMaxAgeDays);
    posts.draw(items, () => expandable(items, (i) => story(i), 40));
  });
  if (!EDITION.pressSearch) return h('div', { class: 'grid thirds' }, posts.el, mentions());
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
