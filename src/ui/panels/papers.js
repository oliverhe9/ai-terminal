import { countNew, isNew } from '../../core/visits.js';
import { subscribe } from '../../core/scheduler.js';
import { extLink, h } from '../../lib/dom.js';
import { age, createPanel } from '../parts.js';

/** Research / Papers: Hugging Face's latest daily list, then arXiv picks. */
export function papersPanel() {
  const panel = createPanel({ id: 'papers', title: 'Research / Papers' });
  const row = (p) => (p.group
    ? h('div', { class: 'group' }, p.group)
    : extLink(p.url, { class: `item paper${isNew(p) ? ' is-new' : ''}`, title: `${p.title}\n\n${p.summary}` },
      p.votes == null ? age(p.ts) : h('span', { class: 'votes', title: 'Upvotes on Hugging Face' }, `▲${p.votes}`),
      h('span', { class: 'text' }, h('span', { class: 'title' }, p.title), h('span', { class: 'note' }, p.summary)),
      p.votes != null && age(p.ts)));

  subscribe('papers', (state) => {
    panel.setStatus(state);
    if (!state.data) return;
    const { hf = [], arxiv = [] } = state.data;
    panel.setNew(countNew([...hf, ...arxiv]));
    panel.setRows([
      ...(hf.length ? [{ group: 'Hugging Face daily papers' }, ...hf] : []),
      ...(arxiv.length ? [{ group: 'arXiv picks · cs.AI and cs.LG' }, ...arxiv] : []),
    ], row, 'No papers right now.');
  });
  return panel.el;
}
