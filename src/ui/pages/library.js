// Reference: glossary, recommended reading, research papers and Hacker News.
import { GLOSSARY } from '../../../config/glossary.js';
import { LEARN } from '../../../config/learn.js';
import { extLink, h } from '../../lib/dom.js';
import { createBlock } from '../parts.js';
import { hackerNewsBlock, papersBlock } from './today.js';

export function libraryPage() {
  const words = createBlock({ title: 'AI glossary' });
  const ai = GLOSSARY.filter((g) => g.ai).sort((a, b) => a.term.localeCompare(b.term));
  words.draw(1, () => h('dl', { class: 'glossary' }, ai.flatMap((g) => [h('dt', {}, g.term), h('dd', {}, g.means, g.why && ` ${g.why}`)])));
  const reading = createBlock({ title: 'Reading list' });
  reading.draw(1, () => LEARN.flatMap((g) => [h('h3', { class: 'sub group' }, g.group),
    ...g.items.map((i) => extLink(i.url, { class: 'row plain' }, h('span', { class: 'headline' }, i.title), h('p', {}, i.note)))]));
  return h('div', { class: 'grid library' }, words.el, reading.el, hackerNewsBlock().el, papersBlock().el);
}
