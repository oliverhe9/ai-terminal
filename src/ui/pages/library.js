// Reference: glossary, recommended reading, research papers and Hacker News.
import { EDITION } from '../../../config/edition.js';
import { GLOSSARY } from '../../../config/glossary.js';
import { LEARN } from '../../../config/learn.js';
import { extLink, h } from '../../lib/dom.js';
import { createBlock } from '../parts.js';
import { hackerNewsBlock, papersBlock } from './today.js';

export function libraryPage() {
  const words = createBlock({ title: 'AI glossary' });
  const list = (ai) => h('dl', { class: 'glossary' }, GLOSSARY.filter((g) => Boolean(g.ai) === ai).sort((a, b) => a.term.localeCompare(b.term))
    .flatMap((g) => [h('dt', { 'data-term': g.term }, g.term), h('dd', {}, g.means, g.why && ` ${g.why}`)]));
  words.draw(1, () => [list(true), EDITION.store && h('h3', { class: 'sub group' }, 'Finance terms on company pages'), EDITION.store && list(false)]);
  const reading = createBlock({ title: 'Reading list' });
  reading.draw(1, () => LEARN.flatMap((g) => [h('h3', { class: 'sub group' }, g.group),
    ...g.items.map((i) => extLink(i.url, { class: 'row plain' }, h('span', { class: 'headline' }, i.title), h('p', {}, i.note)))]));
  return h('div', { class: 'grid library' }, words.el, reading.el, hackerNewsBlock().el, papersBlock().el);
}
