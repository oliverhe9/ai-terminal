import { LEARN } from '../../../config/learn.js';
import { countNew, isNew } from '../../core/visits.js';
import { extLink, h } from '../../lib/dom.js';
import { createPanel } from '../parts.js';

/** Catch Up / Learn: the hand-picked list in config/learn.js. */
export function learnPanel() {
  const panel = createPanel({ id: 'learn', title: 'Catch Up / Learn' });
  const groups = LEARN.map(({ group, items }) => ({ group, items: items.map((i) => ({ ...i, ts: Date.parse(i.added) || 0, dateOnly: true })) }));
  panel.setNew(countNew(groups.flatMap((g) => g.items)));
  panel.setRows(groups.flatMap(({ group, items }) => [{ group }, ...items]), (i) => (i.url
    ? extLink(i.url, { class: `item learn${isNew(i) ? ' is-new' : ''}`, title: `${i.title}: ${i.note}` }, h('span', { class: 'title' }, i.title), h('span', { class: 'note' }, i.note))
    : h('div', { class: 'group' }, i.group)), 'Add links in config/learn.js.');
  return panel.el;
}
