// Search inside the terminal: companies, other stocks, loaded articles, terms and reading.
import { EDITION } from '../../config/edition.js';
import { COMPANIES, LABS } from '../../config/companies.js';
import { GLOSSARY } from '../../config/glossary.js';
import { LEARN } from '../../config/learn.js';
import { searchStocks } from '../../providers/search.js';
import { allStates } from '../core/scheduler.js';
import { addVisitor } from '../resources.js';
import { h } from '../lib/dom.js';
import { go } from './router.js';

/** Every article the app has loaded so far, without repeats. */
function loadedArticles() {
  const found = new Map();
  const add = (list) => list?.forEach?.((i) => i?.title && i.url && i.ts && found.set(i.url, i));
  for (const [key, { data }] of allStates()) {
    if (!data) continue;
    if (data.feeds) Object.values(data.feeds).forEach(add);
    else if (data.labs) Object.values(data.labs).forEach(add);
    else if (key === 'papers') { add(data.hf); add(data.arxiv); } else if (Array.isArray(data)) add(data);
  }
  return [...found.values()];
}

const starts = (text, q) => text.toLowerCase().startsWith(q) || text.toLowerCase().includes(` ${q}`);

function localMatches(q) {
  const words = q.split(/\s+/);
  const all = (text) => words.every((w) => text.toLowerCase().includes(w));
  const wholeWords = (text) => words.every((w) => new RegExp(`(^|\\W)${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|['’]s)?(\\W|$)`, 'i').test(text));
  const rank = (c) => (c.ticker.toLowerCase() === q ? 0 : starts(c.name, q) || starts(c.ticker, q) ? 1 : 2);
  return {
    companies: COMPANIES.filter((c) => c.ticker.toLowerCase().startsWith(q) || starts(c.name, q) || (q.length > 3 && all(c.about))).sort((a, b) => rank(a) - rank(b)).slice(0, 5),
    labs: LABS.filter((l) => !l.ticker && starts(l.name, q)).slice(0, 3),
    terms: GLOSSARY.filter((g) => [g.term, ...(g.also ?? [])].some((t) => starts(t, q))).slice(0, 3),
    articles: q.length < 3 ? [] : loadedArticles().filter((i) => wholeWords(i.title)).sort((a, b) => b.ts - a.ts).slice(0, 6),
    reading: q.length < 3 ? [] : LEARN.flatMap((g) => g.items).filter((i) => all(`${i.title} ${i.note}`)).slice(0, 3),
  };
}

export function setupSearch() {
  const root = document.getElementById('find');
  const input = h('input', {
    type: 'text', placeholder: EDITION.prices ? 'Ticker, company, article or term' : EDITION.webSearch ? 'Search companies, terms or the web' : 'Company, article or term', 'aria-label': EDITION.webSearch ? 'Search this page, or the web' : 'Search companies, stocks and articles', autocomplete: 'off', spellcheck: 'false', 'aria-keyshortcuts': '/ `',
    role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'results',
  });
  const list = h('div', { class: 'results', id: 'results', role: 'listbox', hidden: true });
  root.append(input, list);

  let hits = [];
  let at = 0;
  let timer = 0;

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  const mark = () => {
    hits.forEach((el, i) => { el.id = `hit-${i}`; el.setAttribute('aria-selected', String(i === at)); });
    if (hits.length) input.setAttribute('aria-activedescendant', `hit-${at}`); else input.removeAttribute('aria-activedescendant');
  };

  function choose(run) {
    close();
    input.value = '';
    input.blur();
    run();
  }
  const hit = (run, ...children) => h('button', { class: 'hit', type: 'button', role: 'option', tabindex: -1, onclick: () => choose(run) }, children);
  const group = (title, rows) => (rows.length ? [h('div', { role: 'group', 'aria-label': title }, h('h3', { 'aria-hidden': 'true' }, title), rows)] : []);

  function render(q, stocks) {
    const found = localMatches(q);
    const known = new Set(COMPANIES.map((c) => c.ticker));
    const others = stocks.filter((s) => !known.has(s.ticker)).slice(0, 4);
    list.replaceChildren(
      ...group('Companies', [
        ...found.companies.map((c) => hit(() => go({ page: 'company', id: c.ticker }), h('b', {}, c.ticker), h('span', { class: 'grow' }, c.name))),
        ...found.labs.map((l) => hit(() => go({ page: 'lab', id: l.id }), h('b', {}), h('span', { class: 'grow' }, l.name), h('span', { class: 'quiet' }, 'Private company'))),
      ]),
      ...group('Other stocks', others.map((s) => hit(() => {
        addVisitor(s.ticker, s.name);
        go({ page: 'company', id: s.ticker, name: s.name });
      }, h('b', {}, s.ticker), h('span', { class: 'grow' }, s.name), h('span', { class: 'quiet' }, s.exchange)))),
      ...group('Glossary', found.terms.map((g) => hit(() => go({ page: 'library', id: g.term }), h('span', { class: 'grow' }, h('strong', {}, g.term), `: ${g.means}`)))),
      ...group('Articles', found.articles.map((a) => hit(() => open(a.url, '_blank', 'noopener'), h('span', { class: 'grow' }, a.title), h('span', { class: 'quiet' }, a.source)))),
      ...group('Reading list', found.reading.map((r) => hit(() => open(r.url, '_blank', 'noopener'), h('span', { class: 'grow' }, r.title), h('span', { class: 'quiet' }, r.note)))),
      ...group('News', !EDITION.pressSearch ? [] : [hit(() => go({ page: 'search', id: input.dataset.q }), h('span', { class: 'grow' }, `Search trusted news for “${input.dataset.q}”`))]),
      // Only this sends what was typed anywhere, and only when chosen: to the reader's default search engine.
      ...group('Web', !EDITION.webSearch ? [] : [hit(() => chrome.search.query({ text: input.dataset.q, disposition: 'CURRENT_TAB' }), h('span', { class: 'grow' }, `Search the web for “${input.dataset.q}”`), h('span', { class: 'quiet' }, 'Your search engine'))]),
    );
    if (!list.childElementCount) list.append(h('div', { class: 'empty', role: 'option', 'aria-disabled': 'true', 'aria-selected': 'false' }, 'Nothing here matches.'));
    hits = [...list.querySelectorAll('.hit')];
    at = 0;
    mark();
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const typed = input.value.trim();
    if (!typed) { close(); return; }
    input.dataset.q = typed;
    const q = typed.toLowerCase();
    render(q, []);
    if (!EDITION.prices) return; // the public version sends nothing that is typed
    timer = setTimeout(async () => {
      const stocks = await searchStocks(typed).catch(() => []);
      if (input.dataset.q === typed && stocks.length && !list.hidden) render(q, stocks);
    }, 250);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (list.hidden && input.value) { input.value = ''; input.dispatchEvent(new Event('input')); }
      close();
    } else if (!list.hidden && hits.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      mark();
      hits[at].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && !list.hidden) {
      hits[at]?.click();
    }
  });
  input.addEventListener('focus', () => { if (input.value.trim()) input.dispatchEvent(new Event('input')); });
  document.addEventListener('mousedown', (e) => { if (!root.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => {
    // `/` or the key left of 1 (` or ~ on US keyboards), as in Bloomberg. e.code names the physical key on any layout.
    if ((e.key !== '/' && e.code !== 'Backquote') || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input, textarea')) return;
    e.preventDefault();
    input.focus();
  });
}
