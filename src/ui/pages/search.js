import { searchArticles } from '../../../providers/news.js';
import { h } from '../../lib/dom.js';
import { createBlock, expandable, story } from '../parts.js';
import { backButton } from './company.js';

/** Results of a live news search. */
export function searchPage({ id: text }) {
  const block = createBlock({ title: `News about “${text}”`, note: 'Trusted outlets, past two months', waiting: 'Searching…' });
  searchArticles(text)
    .then((items) => block.draw(items, () => (items.length ? expandable(items, (i) => story(i), 25) : h('p', { class: 'empty' }, 'Nothing found. Try fewer or different words.'))))
    .catch(() => block.draw('failed', () => h('p', { class: 'empty' }, 'The search did not go through. Check your connection and try again.')));
  return { el: h('div', { class: 'grid with-head' }, h('div', { class: 'company-head' }, backButton()), block.el), close() {} };
}
