// Settings and the things a user of the public version should be able to find: what the
// extension does with data, where its content comes from, and how to delete what it saved.
import { EDITION } from '../../../config/edition.js';
import { SETTINGS } from '../../../config/settings.js';
import { LAB_FEEDS, NEWS_FEEDS } from '../../../config/sources.js';
import { clearAll, readAll, remove } from '../../core/cache.js';
import { getPref, setPref } from '../../core/prefs.js';
import { getPriceKey, setPriceKey } from '../../core/price-key.js';
import { extLink, h } from '../../lib/dom.js';
import { createBlock } from '../parts.js';

const sub = (text) => h('h3', { class: 'sub' }, text);
const prose = (...text) => h('p', { class: 'prose' }, ...text);
const site = (page, text) => extLink(`${SETTINGS.siteUrl}${page}`, { class: 'inline-link' }, text);

/** Where the reader adds a key of their own for current prices. */
function priceKeyForm() {
  if (getPriceKey()) {
    return [prose('Your Twelve Data key is in use. Each price updates about every 25 minutes while the market is open.'),
      h('button', { class: 'go alt', type: 'button', onclick: async () => {
        setPriceKey('');
        await remove([...(await readAll()).keys()].filter((k) => /^(days$|quotes$|base:|chart:)/.test(k)));
        location.reload();
      } }, 'Remove key and its prices')];
  }
  const key = h('input', { type: 'password', id: 'price-key', maxlength: 80, autocomplete: 'off', spellcheck: 'false' });
  const note = h('p', { role: 'status', class: 'quiet' });
  const save = h('button', { class: 'go', type: 'button', onclick: async () => {
    const value = key.value.trim();
    if (!value) return;
    note.textContent = 'Checking…';
    try {
      const { series } = await import('../../../providers/stocks.js'); // only the public version has it
      await series('NVDA', '1day', 2, value);
    } catch (err) {
      note.textContent = /401|accept/.test(err.message) ? 'Twelve Data did not accept this key.' : 'Could not reach Twelve Data. Try again in a minute.';
      return;
    }
    setPriceKey(value);
    await remove([...(await readAll()).keys()].filter((k) => /^(quotes$|base:|chart:)/.test(k)));
    location.reload();
  } }, 'Save key');
  return [prose('Charts and the Prices tab come from TradingView, 15 minutes late. To see prices in the watchlist and the day’s movers as well, use your own free key:'),
    h('ol', { class: 'points' }, h('li', {}, 'Create a free account at ', extLink('https://twelvedata.com/pricing', { class: 'inline-link' }, 'twelvedata.com'), ' (the Basic plan, for personal use).'), h('li', {}, 'Copy the API key it gives you and paste it here.')),
    h('label', { for: 'price-key', class: 'sub' }, 'Twelve Data API key (optional)'), h('div', {}, key, save), note,
    prose('The key is saved in this browser and sent only to Twelve Data, which can also see your IP address. The watchlist fills in over about six minutes.')];
}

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
    wipe.replaceWith(h('div', {}, prose('This deletes your name, price key, lesson progress and exercise answers. It cannot be undone.'),
      h('button', { class: 'go', type: 'button', onclick: async () => { localStorage.clear(); await clearAll(); location.reload(); } }, 'Delete everything')));
  } }, 'Delete my data');

  you.draw(1, () => h('div', { class: 'pad form' },
    h('label', { for: 'your-name', class: 'sub' }, 'Name for the greeting (optional)'),
    h('div', {}, name, h('button', { class: 'go', type: 'button', onclick: save }, 'Save')), saved,
    sub('Share prices'), ...priceKeyForm(),
    sub('Your data'),
    prose('Your name, view choices, lesson progress and exercise answers stay in this browser and are never sent to anyone. A price key, if you add one, is sent only to Twelve Data. Removing the extension deletes them too.'),
    wipe));

  const privacy = createBlock({ title: 'Privacy' });
  privacy.draw(1, () => h('div', { class: 'pad' },
    prose('AI Terminal has no accounts, ads, analytics or tracking, and it cannot see the pages you visit. What you type in its search box is matched in your browser and goes nowhere.'),
    prose('To show content, your browser requests it from the sites listed under Sources. As with any website, each one can see your IP address and browser type. Opening a company page asks the SEC for that company’s filings. Opening a company page or the Prices tab shows a frame from TradingView, which sees your IP address and which companies are shown. If you add a price key, Twelve Data receives it along with the companies shown. No cookies are sent.'),
    h('p', { class: 'prose' }, site('privacy.html', 'Privacy policy'), ' · ', site('terms.html', 'Terms of use'), ' · ', site('accessibility.html', 'Accessibility'), ' · ', site('support.html', 'Help and contact')),
    sub('Not advice'),
    prose('This is for learning and general information. It is not investment, financial, legal or other professional advice, and nothing here is a recommendation to buy or sell anything. Check the original source before relying on a figure.'),
    sub('Written by AI'),
    prose('The briefing, company notes, lessons and exercises are written by Claude, an AI model made by Anthropic, from public sources. They are checked for format, not reviewed line by line by a person. They can be wrong or out of date.')));

  const sources = createBlock({ title: 'Sources' });
  const row = (title, note) => h('li', {}, h('b', {}, title), ` ${note}`);
  sources.draw(1, () => h('div', { class: 'pad' }, h('ul', { class: 'points' },
    row('SEC:', 'filings, financials, earnings releases and past closing prices. The SEC does not guarantee that those prices match other sources.'),
    row('Twelve Data:', 'prices in the watchlist, only if you add your own key.'),
    row(`${NEWS_FEEDS.map((f) => f.name).join(', ')}:`, 'headlines from its public feed. Every headline opens the original article.'),
    row(`${[...new Set(LAB_FEEDS.map((f) => f.name))].join(', ')}:`, 'posts from their public feeds.'),
    row('TradingView:', 'price charts and quotes, shown in its own frames and 15 minutes late; and the charting software, Lightweight Charts™, Copyright 2026 TradingView, Inc.'),
    row('arXiv:', 'research papers. Thank you to arXiv for use of its open access interoperability.'),
    row('Hacker News:', 'discussions, through its public search service by Algolia.'),
    row('GitHub:', 'hosts the briefing, notes and lessons.')),
  prose('AI Terminal is an independent project. It is not affiliated with or endorsed by any of these organizations or by the companies it covers. Names and trademarks belong to their owners.')));

  return h('div', { class: 'grid thirds' }, you.el, privacy.el, sources.el);
}
