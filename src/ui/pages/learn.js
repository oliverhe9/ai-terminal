import { GLOSSARY } from '../../../config/glossary.js';
import { LEARN } from '../../../config/learn.js';
import { subscribe } from '../../core/scheduler.js';
import { extLink, h } from '../../lib/dom.js';
import { formatCount } from '../../lib/format.js';
import { createBlock, expandable, story } from '../parts.js';

export function learnPage() {
  const start = createBlock({ title: 'Start here' });
  start.draw(1, () => LEARN.flatMap((g) => [h('h3', { class: 'sub' }, g.group),
    ...g.items.map((i) => extLink(i.url, { class: 'story' }, h('div', { class: 'headline' }, i.title), h('div', { class: 'by' }, i.note)))]));

  const words = createBlock({ title: 'Words you will run into' });
  words.draw(1, () => h('dl', { class: 'glossary' }, GLOSSARY.flatMap((g) => [h('dt', {}, g.term), h('dd', {}, g.means)])));

  const talk = createBlock({ title: 'What engineers are talking about', note: 'Hacker News, last 24 hours' });
  subscribe('discuss', (state) => {
    talk.setStatus(state);
    if (!state.data) return;
    const row = (s) => h('div', { class: 'story' },
      extLink(s.url, {}, h('div', { class: 'headline' }, s.title)),
      h('div', { class: 'by' }, `${formatCount(s.points)} points · `, extLink(s.discussion, { class: 'inline-link' }, `${formatCount(s.comments)} comments`)));
    talk.draw(state.data, () => (state.data.length ? expandable(state.data, row, 8) : h('p', { class: 'empty' }, 'Nothing about AI in the last day.')));
  });

  const papers = createBlock({ title: 'New research papers', note: 'Technical' });
  subscribe('papers', (state) => {
    papers.setStatus(state);
    if (!state.data) return;
    const items = [...(state.data.hf ?? []).map((p) => ({ ...p, source: 'Hugging Face daily papers' })), ...(state.data.arxiv ?? []).map((p) => ({ ...p, source: 'arXiv' }))];
    papers.draw(items, () => expandable(items, (p) => story(p, { summary: false }), 5));
  });
  return h('div', { class: 'view halves' }, h('div', {}, start.el, talk.el, papers.el), words.el);
}
