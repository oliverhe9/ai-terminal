import { countNew, isNew } from '../../core/visits.js';
import { subscribe } from '../../core/scheduler.js';
import { extLink, h } from '../../lib/dom.js';
import { formatCount } from '../../lib/format.js';
import { age, createPanel } from '../parts.js';

/** What the Internet is Discussing: AI stories on Hacker News from the last 24 hours. */
export function discussPanel() {
  const panel = createPanel({ id: 'discuss', title: 'What the Internet is Discussing' });
  subscribe('discuss', (state) => {
    panel.setStatus(state);
    if (!state.data) return;
    panel.setNew(countNew(state.data));
    panel.setRows(state.data, (s) => h('div', { class: `item talk${isNew(s) ? ' is-new' : ''}` },
      extLink(s.url, { class: 'link', title: s.title },
        h('span', { class: 'votes', title: 'Points' }, `▲${formatCount(s.points)}`),
        h('span', { class: 'title' }, s.title),
        age(s.ts)),
      extLink(s.discussion, { class: 'comments', title: 'Open the Hacker News thread' }, `${formatCount(s.comments)} cmts`)),
    'No AI stories on Hacker News in the last day.');
  });
  return panel.el;
}
