import { COMPANIES, LABS, SEGMENTS } from '../../../config/companies.js';
import { FEED_LIMITS } from '../../../config/sources.js';
import { GLOSSARY } from '../../../config/glossary.js';
import { LEARN } from '../../../config/learn.js';
import { DEFAULT_TOPIC, TOPICS } from '../../../config/topics.js';
import { mergeFeeds } from '../../../providers/feeds.js';
import { newYork } from '../../core/market.js';
import { getPref, setPref } from '../../core/prefs.js';
import { follow, getState, subscribe } from '../../core/scheduler.js';
import { countNew } from '../../core/visits.js';
import { classify, compileTopics } from '../../lib/classify.js';
import { dedupe } from '../../lib/dedupe.js';
import { extLink, h } from '../../lib/dom.js';
import { direction, formatPct } from '../../lib/format.js';
import { explainMove, rankStories } from '../../lib/rank.js';
import { currentStatus, defineCompanyNews, quoteFor, ranked, segmentMove } from '../../resources.js';
import { age, choice, createBlock, expandable, story } from '../parts.js';
import { go } from '../router.js';

const PERIODS = [{ id: '1D', label: 'Last session' }, { id: '5D', label: 'Past week' }, { id: '1M', label: 'Past month' }];
const LOOKBACK_DAYS = { '1D': 4, '5D': 8, '1M': 32 };
const PER_SIDE = 4;

const topics = compileTopics(TOPICS);
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'America/New_York' });

/** "Chip stocks did best, up 4.1% on average…" */
function marketSentence() {
  const quotes = getState('quotes').data;
  if (!quotes) return '';
  const groups = SEGMENTS.filter((s) => s.id !== 'frontier')
    .map((s) => ({ name: s.plural, pct: segmentMove(s.id, '1D') }))
    .filter((g) => Number.isFinite(g.pct)).sort((a, b) => b.pct - a.pct);
  if (groups.length < 2) return '';
  const last = Math.max(...Object.values(quotes).map((q) => q.time ?? 0));
  const today = newYork(last).date === newYork(Date.now()).date;
  const day = today ? 'today' : `on ${weekday.format(last)}`;
  const live = today && currentStatus() === 'open';
  const say = (pct) => `${pct >= 0 ? 'up' : 'down'} ${Math.abs(pct).toFixed(1)}%`;
  const best = groups[0];
  const worst = groups.at(-1);
  const tone = best.pct <= 0 ? `Tech fell across the board ${day}.` : worst.pct >= 0 ? `Tech rose across the board ${day}.` : `Tech was split ${day}.`;
  const did = live ? 'are doing' : 'did';
  return `${tone} ${best.name} ${did} best, ${say(best.pct)} on average. ${worst.name} ${did} worst, ${say(worst.pct)}. The Nasdaq-100, a common yardstick for big tech, ${live ? 'is' : 'finished'} ${say(quoteFor('QQQ', '1D').pct)}.`;
}

/** What to say when no article explains a move. */
function groupNote(company, pct, period) {
  const segment = SEGMENTS.find((s) => s.id === company.segment);
  const group = segmentMove(segment.id, period, company.ticker);
  if (segment.id === 'frontier' || !Number.isFinite(group)) return 'No trusted outlet has explained this one yet.';
  const name = segment.plural.replace(/^(The big|[A-Z][a-z])/, (w) => w.toLowerCase());
  const also = Math.sign(group) === Math.sign(pct) ? `Other ${name.replace(/^the /, '')} ${group > 0 ? 'rose' : 'fell'} too, ${Math.abs(group).toFixed(1)}% on average.` : `Its group went the other way (${formatPct(group)}).`;
  return `No headline explains it yet. ${also}`;
}

function moversBlock() {
  const saved = getPref('movers');
  let period = PERIODS.some((p) => p.id === saved) ? saved : '1D';
  const block = createBlock({
    title: 'Biggest movers, and why',
    tools: choice('Time period', PERIODS, period, (p) => { period = p; setPref('movers', p); update(); }),
  });
  const following = new Map(); // ticker -> stop
  let up = [];
  let down = [];

  const row = ({ company, pct, reason }) => h('button', { class: 'mover', type: 'button', onclick: () => go({ page: 'company', id: company.ticker }) },
    h('span', { class: `pct ${direction(pct)}` }, formatPct(pct).replace(/\.(\d)\d%/, '.$1%')),
    h('span', { class: 'who' }, company.name, h('span', {}, company.ticker)),
    h('span', { class: 'because' }, reason ? [reason.title, h('i', {}, ` ${reason.source}`)] : groupNote(company, pct, period)));

  function draw() {
    const used = new Set(); // one article should not explain every row
    const withReason = ({ company, pct }) => {
      const news = getState(`company:${company.ticker}`).data ?? [];
      const reason = explainMove(news, pct, { maxAgeDays: LOOKBACK_DAYS[period] }).find((a) => !used.has(a.title));
      if (reason) used.add(reason.title);
      return { company, pct, reason: reason && { title: reason.title, source: reason.source } };
    };
    const column = (rows, none) => h('div', {}, rows.length ? rows.map(row) : h('p', { class: 'empty' }, none));
    block.draw([up.map(withReason), down.map(withReason)], ([a, b]) => h('div', { class: 'mover-cols' },
      column(a, 'Nothing on your list went up.'), column(b, 'Nothing on your list went down.')));
  }

  /** Works out who moved most, and follows the news for those companies only. */
  function update() {
    block.setStatus(getState('quotes'));
    const all = ranked(period);
    if (!all.length) return;
    up = all.filter((q) => q.pct > 0).slice(0, PER_SIDE);
    down = all.filter((q) => q.pct < 0).slice(-PER_SIDE).reverse();
    const wanted = new Set([...up, ...down].map((q) => q.company.ticker));
    for (const [ticker, stop] of following) if (!wanted.has(ticker)) { stop(); following.delete(ticker); }
    for (const ticker of wanted) {
      if (following.has(ticker)) continue;
      following.set(ticker, null);
      following.set(ticker, follow(defineCompanyNews(ticker), draw));
    }
    draw();
  }

  subscribe('quotes', update);
  for (const p of ['5D', '1M']) subscribe(`base:${p}`, () => p === period && update());
  return block.el;
}

function storiesBlock() {
  let topic = 'all';
  let stories = [];
  const block = createBlock({
    title: 'Worth reading',
    tools: choice('Topic', [{ id: 'all', label: 'All' }, ...TOPICS], topic, (id) => { topic = id; draw(); }),
  });
  function draw() {
    const shown = stories.filter((s) => topic === 'all' || s.topics.includes(topic)).slice(0, 40);
    block.draw([topic, shown], () => (shown.length
      ? [story(shown[0], { lead: true }), ...expandable(shown.slice(1), (s) => story(s), 11)]
      : h('p', { class: 'empty' }, 'Nothing recent on this topic.')));
  }
  function load() {
    const states = [getState('news'), getState('labPosts')];
    block.setStatus(...states);
    if (!states.some((s) => s.data)) return;
    const merged = states.flatMap((s) => (s.data ? mergeFeeds(s.data, FEED_LIMITS.maxAgeDays) : [])).sort((a, b) => b.ts - a.ts);
    stories = rankStories(dedupe(merged)).map((s) => ({ ...s, topics: classify(s.title, topics, DEFAULT_TOPIC[s.category]) }));
    const fresh = countNew(stories);
    block.setNote(fresh ? `${fresh} new since your last visit` : '');
    draw();
  }
  subscribe('news', load);
  subscribe('labPosts', load);
  return block.el;
}

/** Opens the stock page for labs that are listed, or a news page for private ones. */
export const openLab = ({ id, ticker }) => go(COMPANIES.some((c) => c.ticker === ticker) ? { page: 'company', id: ticker } : { page: 'lab', id });

function labsBlock() {
  const block = createBlock({ title: 'From the AI labs' });
  subscribe('labNews', (state) => {
    block.setStatus(state);
    if (!state.data) return;
    const rows = LABS.map((lab) => ({ id: lab.id, name: lab.name, ticker: lab.ticker, item: state.data.labs[lab.id]?.[0] }))
      .filter((r) => r.item).sort((a, b) => b.item.ts - a.item.ts).slice(0, 6);
    block.draw(rows, () => [
      ...rows.map((r) => h('button', { class: 'lab-row', type: 'button', onclick: () => openLab(r) },
        h('strong', {}, r.name), h('span', { class: 'quiet' }, ' · ', age(r.item.ts)), h('span', { class: 'headline' }, r.item.title))),
      h('button', { class: 'more', type: 'button', onclick: () => go({ page: 'labs' }) }, 'All labs and their announcements'),
    ]);
  });
  return block.el;
}

/** One term and one link, changing daily. */
function lessonBlock() {
  const day = Math.floor(Date.now() / 86_400_000);
  const term = GLOSSARY[day % GLOSSARY.length];
  const reading = LEARN.flatMap((g) => g.items);
  const pick = reading[day % reading.length];
  const block = createBlock({ title: 'Learn one thing today' });
  block.draw(1, () => [h('p', { class: 'prose', style: 'margin-top:12px' }, h('strong', {}, `${term.term}. `), term.means),
    h('p', { class: 'by', style: 'margin-top:8px' }, 'Then read: ', extLink(pick.url, { class: 'inline-link' }, pick.title))]);
  return block.el;
}

export function todayPage() {
  const lede = h('p', { class: 'lede' });
  subscribe('quotes', () => {
    lede.textContent = marketSentence();
    lede.hidden = !lede.textContent;
  });
  return h('div', { class: 'view today' },
    h('div', { class: 'wide' }, lede, moversBlock()),
    storiesBlock(),
    h('div', {}, lessonBlock(), labsBlock()));
}
