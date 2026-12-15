// Settings and the things a user of the public version should be able to find: what the
// extension does with data, where its content comes from, and how to delete what it saved.
import { COMPANIES, SEGMENTS } from '../../../config/companies.js';
import { EDITION } from '../../../config/edition.js';
import { SETTINGS } from '../../../config/settings.js';
import { LAB_FEEDS, NEWS_FEEDS } from '../../../config/sources.js';
import { clearAll } from '../../core/cache.js';
import { followed, onFollow, toggleFollow } from '../../core/following.js';
import { getPref, setPref } from '../../core/prefs.js';
import { extLink, h } from '../../lib/dom.js';
import { choice, createBlock } from '../parts.js';
import { go } from '../router.js';

const sub = (text) => h('h3', { class: 'sub' }, text);
const prose = (...text) => h('p', { class: 'prose' }, ...text);
const site = (page, text) => extLink(`${SETTINGS.siteUrl}${page}`, { class: 'inline-link' }, text);

export function settingsPage() {
  const you = createBlock({ title: 'Settings' });
  const name = h('input', { type: 'text', id: 'your-name', maxlength: 40, autocomplete: 'off' });
  name.value = getPref('name', EDITION.name);
  const saved = h('p', { role: 'status', class: 'quiet' });
  const save = () => {
    setPref('name', name.value.trim());
    dispatchEvent(new Event('name-changed'));
    saved.textContent = 'Saved in this browser.';
  };
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });

  const wipe = h('button', { class: 'go alt', type: 'button', onclick: () => {
    const sure = h('button', { class: 'go', type: 'button', onclick: async () => { localStorage.clear(); await clearAll(); location.reload(); } }, 'Delete everything');
    wipe.replaceWith(h('div', {}, prose('This deletes your name, followed companies, view choices, lesson progress, exercise answers and saved downloads. It cannot be undone.'),
      sure));
    sure.focus();
  } }, 'Delete my data');

  const boxes = new Map(COMPANIES.map((c) => [c.ticker, h('input', { type: 'checkbox', onchange: () => toggleFollow(c.ticker) })]));
  onFollow(() => boxes.forEach((box, ticker) => { box.checked = followed().includes(ticker); }));
  const companies = h('div', { class: 'choices' }, SEGMENTS.map((s) => h('fieldset', {}, h('legend', { class: 'sub' }, s.name),
    COMPANIES.filter((c) => c.segment === s.id).map((c) => h('label', {}, boxes.get(c.ticker), ` ${c.name}`)))));

  you.draw(1, () => h('div', { class: 'pad form' },
    h('label', { for: 'your-name', class: 'sub' }, 'Name for the greeting (optional)'),
    h('div', {}, name, h('button', { class: 'go', type: 'button', onclick: save }, 'Save')), saved,
    sub('Theme'), choice('Theme', [{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }, { id: 'system', label: 'Same as system' }], getPref('theme', 'dark'), (id) => { setPref('theme', id); location.reload(); }),
    sub('Companies to follow'), prose('They move to the top of the list on the left, and Home can show only their filings.'), companies,
    sub('Your data'),
    prose('Your name, the companies you follow, view choices, lesson progress and exercise answers stay in this browser and are never sent to anyone. Removing the extension deletes them too.'),
    h('p', {}, h('button', { class: 'go alt', type: 'button', onclick: () => { setPref('welcomed', false); dispatchEvent(new Event('welcome-changed')); go({ page: 'today' }); } }, 'Show the welcome note again')),
    wipe));

  const privacy = createBlock({ title: 'Privacy' });
  privacy.draw(1, () => h('div', { class: 'pad' },
    prose('AI Terminal has no accounts, ads, analytics or tracking, and it cannot see the pages you visit. What you type in its search box is matched in your browser and goes nowhere, unless you choose Search the web, which sends it to your own search engine.'),
    prose('To show content, your browser requests it from the sites listed under Sources. As with any website, each one can see your IP address and browser type. Opening a company page asks the SEC for that company’s filings. Opening a company page or the Prices tab shows a frame from TradingView, which sees your IP address and which companies are shown. No cookies are sent.'),
    h('p', { class: 'prose' }, site('privacy.html', 'Privacy policy'), ' · ', site('terms.html', 'Terms of use'), ' · ', site('accessibility.html', 'Accessibility'), ' · ', site('support.html', 'Help and contact')),
    sub('Not advice'),
    prose('This is for learning and general information. It is not investment, financial, legal or other professional advice, and nothing here is a recommendation to buy or sell anything. Check the original source before relying on a figure.'),
    sub('Written by AI'),
    prose('The briefing, company notes, lessons and exercises are written by Claude, an AI model made by Anthropic, from public sources. They are checked for format, not reviewed line by line by a person. They can be wrong or out of date.')));

  const sources = createBlock({ title: 'Sources' });
  const row = (title, note) => h('li', {}, h('b', {}, title), ` ${note}`);
  sources.draw(1, () => h('div', { class: 'pad' }, h('ul', { class: 'points' },
    row('SEC:', 'filings, financials, earnings releases and past closing prices. The SEC does not guarantee that those prices match other sources.'),
    row(`${NEWS_FEEDS.map((f) => f.name).join(', ')}:`, 'headlines from its public feed. Every headline opens the original article.'),
    row(`${[...new Set(LAB_FEEDS.map((f) => f.name))].join(', ')}:`, 'posts from their public feeds.'),
    row('TradingView:', 'price charts and quotes, shown in its own frames and 15 minutes late; and the charting software, Lightweight Charts™, Copyright 2026 TradingView, Inc.'),
    row('arXiv:', 'research papers. Thank you to arXiv for use of its open access interoperability.'),
    row('Hacker News:', 'discussions, through its public search service by Algolia.'),
    row('GitHub:', 'hosts the briefing, notes and lessons.')),
  prose('AI Terminal is an independent project. It is not affiliated with or endorsed by any of these organizations or by the companies it covers. Names and trademarks belong to their owners.')));

  return h('div', { class: 'grid thirds' }, you.el, privacy.el, sources.el);
}
