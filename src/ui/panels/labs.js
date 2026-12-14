import { LABS } from '../../../config/companies.js';
import { countNew, isNew } from '../../core/visits.js';
import { subscribe } from '../../core/scheduler.js';
import { h } from '../../lib/dom.js';
import { age, createPanel } from '../parts.js';

/** Labs Tracker: the latest headline for each lab. Clicking a row opens its detail view. */
export function labsPanel(onOpen) {
  const panel = createPanel({ id: 'labs', title: 'Labs Tracker' });
  subscribe('labNews', (state) => {
    panel.setStatus(state);
    // Labs are listed even before any headline arrives.
    const rows = LABS.map(({ id, name, ticker }) => ({ id, name, ticker, item: state.data?.labs[id]?.[0] }));
    panel.setNew(countNew(rows.map((r) => r.item)));
    panel.setRows(rows, ({ id, name, ticker, item }) => h('button', {
      type: 'button', class: `item lab${isNew(item) ? ' is-new' : ''}`, title: item?.title ?? name, onclick: () => onOpen(id),
    },
    item ? age(item.ts) : h('span', { class: 'age' }),
    h('span', { class: 'lead' }, h('span', { class: 'title' }, name), ticker && h('span', { class: 'tag' }, ticker)),
    h('span', { class: 'title' }, item?.title ?? (state.data ? 'No recent headlines' : '')),
    item && h('span', { class: 'src' }, item.source)));
  });
  return panel.el;
}
