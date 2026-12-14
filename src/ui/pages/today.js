// The home page: movers, news, AI labs and the learning desk, all on one screen.
import { EDITION } from '../../../config/edition.js';
import { COMPANIES, INDICES, LABS, SEGMENTS } from '../../../config/companies.js';
import { FEED_LIMITS } from '../../../config/sources.js';
import { DEFAULT_TOPIC, TOPICS } from '../../../config/topics.js';
import { mergeFeeds } from '../../../providers/feeds.js';
import { newYork } from '../../core/market.js';
import { followed, onFollow } from '../../core/following.js';
import { getPref, setPref } from '../../core/prefs.js';
import { follow, getState, subscribe } from '../../core/scheduler.js';
import { loadDaily, onWritten } from '../../core/written.js';
import { wireItems } from '../../lib/breaking.js';
import { classify, compileTopics } from '../../lib/classify.js';
import { dedupe } from '../../lib/dedupe.js';
import { extLink, h } from '../../lib/dom.js';
import { shortDate } from '../../lib/explain.js';
import { direction, formatCount, formatPct } from '../../lib/format.js';
import { explainMove, rankStories, trustOf } from '../../lib/rank.js';
import { defineCompanyNews, quoteFor, ranked, segmentMove } from '../../resources.js';
import { deskPanel } from '../desk.js';
import { priceTable } from '../tradingview.js';
import { aiNote, choice, createBlock, dayKey, expandable, flash, story, tabbed, timeline } from '../parts.js';
import { go } from '../router.js';

const PERIODS = [{ id: '1D', label: '1D' }, { id: '5D', label: '1W' }, { id: '1M', label: '1M' }];
const LOOKBACK_DAYS = { '1D': 4, '5D': 8, '1M': 32 };
const PER_SIDE = 5;
const TOP_STORIES = 40;
const BREAKING_FOR = 2 * 3_600_000;
const BRIEFING_MAX_AGE = 60 * 3_600_000; // a Friday note should not still be up on Monday

const topics = compileTopics(TOPICS);
const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/New_York' });
const empty = (text) => h('p', { class: 'empty' }, text);

/** The index, then sector averages from best to worst. */
function tape(period) {
  const groups = SEGMENTS.map((s) => [s.name, segmentMove(s.id, period)]).filter(([, pct]) => Number.isFinite(pct)).sort((a, b) => b[1] - a[1]);
  return [[INDICES[0].label, quoteFor(INDICES[0].ticker, period).pct], ...groups];
}

/** What to say when no article explains a move. */
function groupNote(company, pct, period) {
  const segment = SEGMENTS.find((s) => s.id === company.segment);
  const group = segmentMove(segment.id, period, company.ticker);
  const together = Number.isFinite(group) && Math.sign(group) === Math.sign(pct) && Math.abs(group) >= 0.5;
  return together ? `No single catalyst. Peers ${formatPct(group)}` : 'No clear catalyst';
}

function moversPanel() {
  const saved = getPref('movers');
  let period = PERIODS.some((p) => p.id === saved) ? saved : '1D';
  const block = createBlock({
    title: 'Movers', area: 'movers',
    tools: choice('Time period', PERIODS, period, (p) => { period = p; setPref('movers', p); update(true); }),
  });
  const following = new Map(); // ticker -> stop
  const shownPct = new Map();  // ticker -> { el, last }
  const tapeEl = h('div', { class: 'tape' });
  let rows = [];
  let orderedAt = 0;

  const row = ({ company, pct, reason }) => {
    const el = h('span', { class: `pct ${direction(pct)}` }, formatPct(pct));
    shownPct.set(company.ticker, { el, last: pct });
    return h('button', { class: 'mover', type: 'button', 'data-ticker': company.ticker, title: company.name, onclick: () => go({ page: 'company', id: company.ticker }) },
      el, h('span', { class: 'tick' }, company.ticker),
      reason ? h('span', {}, reason.title, ' ', h('i', {}, reason.source)) : h('span', { class: 'quiet' }, groupNote(company, pct, period)));
  };

  function draw() {
    const used = new Set(); // one article should not explain every row
    const shown = rows.map(({ company, pct }) => {
      const news = getState(`company:${company.ticker}`).data ?? [];
      const reason = explainMove(news, pct, { maxAgeDays: LOOKBACK_DAYS[period] }).find((a) => !used.has(a.title));
      if (reason) used.add(reason.title);
      return { company, pct, reason: reason && { title: reason.title, source: reason.source } };
    });
    const side = (name, list) => h('div', {}, h('h3', { class: 'sub group' }, name), list.length ? list.map(row) : empty('None'));
    block.draw([period, shown.map((s) => [s.company.ticker, s.reason])], () => [tapeEl, h('div', { class: 'sides' },
      side('Gainers', shown.filter((s) => s.pct > 0)), side('Losers', shown.filter((s) => s.pct < 0)))]);
  }

  /** Prices change every second, so only the numbers are touched. */
  function drawNumbers() {
    tapeEl.replaceChildren(...tape(period).map(([name, pct]) => h('span', {}, name, ' ', h('span', { class: direction(pct) }, formatPct(pct)))));
    for (const [ticker, shown] of shownPct) {
      const { pct } = quoteFor(ticker, period);
      if (!Number.isFinite(pct)) continue;
      shown.el.textContent = formatPct(pct);
      shown.el.className = `pct ${direction(pct)}`;
      flash(shown.el, shown.last, pct);
      shown.last = pct;
    }
  }

  /** Works out who moved most, and follows the news for those companies only. */
  function update(force) {
    const quotes = getState('quotes');
    block.setStatus(quotes);
    const all = ranked(period);
    if (!all.length) return;
    const last = Math.max(...Object.values(quotes.data).map((q) => q.time ?? 0));
    block.setNote(period !== '1D' ? '' : newYork(last).date === newYork(Date.now()).date ? 'today' : `${dayName.format(last)} close`);
    // Reorder now and then, and never under the pointer.
    if (force !== true && rows.length && (Date.now() - orderedAt < 10_000 || block.body.matches(':hover'))) { drawNumbers(); return; }
    orderedAt = Date.now();
    const up = all.filter((q) => q.pct > 0).slice(0, PER_SIDE);
    const down = all.filter((q) => q.pct < 0).slice(-PER_SIDE).reverse();
    rows = [...up, ...down];
    const wanted = new Set(rows.map((q) => q.company.ticker));
    for (const [ticker, stop] of following) if (!wanted.has(ticker)) { stop?.(); following.delete(ticker); shownPct.delete(ticker); }
    for (const ticker of wanted) {
      if (following.has(ticker)) continue;
      following.set(ticker, null);
      following.set(ticker, follow(defineCompanyNews(ticker), draw));
    }
    draw();
    drawNumbers();
  }

  subscribe('quotes', update);
  for (const p of ['5D', '1M']) subscribe(`base:${p}`, () => p === period && update(true));
  return block.el;
}

/** Who is likely to report next. */
function calendarBlock() {
  const block = createBlock({ title: 'Earnings dates' });
  subscribe('watch', (state) => {
    block.setStatus(state);
    if (!state.data) return;
    const due = Object.entries(state.data.companies).filter(([, c]) => c.next).map(([ticker, c]) => ({ ticker, next: c.next })).sort((a, b) => a.next.localeCompare(b.next));
    block.draw(due, () => [empty('Estimates, from the date each company reported a year earlier.'),
      ...due.map(({ ticker, next }) => h('button', { class: 'filing own', type: 'button', onclick: () => go({ page: 'company', id: ticker }) },
        h('span', { class: 'time' }, Date.parse(next) < Date.now() ? 'Due' : `~${shortDate(next)}`), h('span', { class: 'tick' }, ticker), h('span', { class: 'what' }, COMPANIES.find((c) => c.ticker === ticker)?.name)))]);
  });
  return block;
}

/** Today's briefing, or null once it is too old to be useful. */
export async function currentBriefing() {
  const daily = await loadDaily();
  return daily && Date.now() - Date.parse(daily.updated) < BRIEFING_MAX_AGE ? daily : null;
}

const briefingDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

/** For someone who has just installed the public version. */
const welcomeNote = (redraw) => h('section', { class: 'welcome', 'aria-label': 'Welcome' }, h('h3', {}, 'Welcome to AI Terminal'),
  h('p', {}, 'This page is for following the AI industry and learning how it works. It opens with the day’s briefing, below. The panel beside it has three short lessons a day with exercises. The list on the left opens each company’s results, guidance, filings and price chart.'),
  h('p', {}, 'Follow the companies you care about and they move to the top of the list.'),
  h('div', { class: 'actions' }, h('button', { class: 'go', type: 'button', onclick: () => go({ page: 'settings' }) }, 'Choose companies'),
    h('button', { class: 'go alt', type: 'button', onclick: () => { setPref('welcomed', true); redraw(); } }, 'Close this note')));

/** New SEC filings from every company, newest first, or only from those the reader follows. */
function filingsBlock() {
  let which = getPref('filings') === 'mine' ? 'mine' : 'all';
  const block = createBlock({ title: 'Filings', tools: choice('Companies', [{ id: 'all', label: 'All' }, { id: 'mine', label: 'Following' }], which, (id) => { which = id; setPref('filings', id); draw(); }) });
  function draw() {
    const state = getState('watch');
    block.setStatus(state);
    if (!state.data) return;
    const mine = followed();
    const rows = Object.entries(state.data.companies).filter(([ticker]) => which === 'all' || mine.includes(ticker))
      .flatMap(([ticker, c]) => c.filings.map((f) => ({ ...f, ticker }))).sort((a, b) => b.filed.localeCompare(a.filed) || (b.at ?? 0) - (a.at ?? 0));
    const row = (f) => extLink(f.url, { class: `filing${f.major || f.results || /^(10|20)-/.test(f.form) ? ' key' : ''}` },
      h('span', { class: 'time' }, shortDate(f.filed)), h('span', { class: 'tick' }, f.ticker), h('span', { class: 'form' }, f.form), h('span', { class: 'what' }, f.what));
    block.draw([which, mine, rows], () => (rows.length ? expandable(rows, row, 40)
      : empty(which === 'mine' && !mine.length ? 'You are not following any company yet. Open one from the list and choose Follow.' : 'No filings in the last 45 days.')));
  }
  subscribe('watch', draw);
  onFollow(draw);
  return block;
}

function briefingBlock() {
  const block = createBlock({ title: 'Briefing' });
  // The public version keeps an older briefing up, with its date, rather than showing nothing.
  const latest = EDITION.store ? loadDaily : currentBriefing;
  const draw = async () => {
    const daily = await latest();
    const welcome = EDITION.store && !getPref('welcomed');
    block.draw([daily, welcome], () => [welcome && welcomeNote(draw), ...(daily ? [aiNote(`${briefingDay.format(Date.parse(daily.updated))}. `), daily.items.map((i) => h('article', { class: 'brief-item' }, h('h3', {}, i.headline), h('p', {}, i.what),
    h('p', {}, h('b', {}, EDITION.store ? 'Why it matters' : 'Read-through'), i.why),
    h('p', {}, i.links.map((l, n) => [n > 0 && ', ', extLink(l.url, { class: 'inline-link' }, l.title)]))))] : [empty(EDITION.store ? 'The briefing could not be loaded.' : 'No briefing in the last 60 hours.')])]);
  };
  onWritten(draw);
  return block;
}

function newsPanel() {
  let topic = 'all';
  let stories = [];
  const top = createBlock({
    title: 'Top news',
    tools: choice('Topic', [{ id: 'all', label: 'All' }, ...TOPICS], topic, (id) => { topic = id; draw(); }),
  });
  const latest = createBlock({ title: 'All news' });
  function draw() {
    const today = dayKey(Date.now()); // the day headings change at midnight
    const breaking = wireItems(stories, getState('watch').data).filter((i) => i.major && Date.now() - i.ts < BREAKING_FOR).slice(0, 3);
    const urgent = new Set(breaking.map((i) => i.url));
    // The ranking picks the stories. They are then shown newest first.
    const shown = stories.filter((s) => !urgent.has(s.url) && (topic === 'all' || s.topics.includes(topic))).slice(0, TOP_STORIES);
    top.draw([topic, shown, breaking, today], () => [
      breaking.length > 0 && h('div', { class: 'breaking' }, h('h3', { class: 'day' }, 'Breaking'), breaking.map((i) => story(i))),
      shown.length ? timeline(shown) : empty('Nothing recent on this topic.')]);
    latest.draw([stories, today], () => timeline(stories));
  }
  function load() {
    const states = ['wire', 'news', 'labPosts'].map(getState);
    top.setStatus(...states);
    latest.setStatus(...states);
    if (!states.some((s) => s.data)) return;
    const merged = states.flatMap((s) => (s.data ? mergeFeeds(s.data, FEED_LIMITS.maxAgeDays) : [])).sort((a, b) => b.ts - a.ts);
    stories = rankStories(dedupe(merged)).map((s) => ({ ...s, topics: classify(s.title, topics, DEFAULT_TOPIC[s.category]) }));
    draw();
  }
  for (const key of ['wire', 'news', 'labPosts', 'watch']) subscribe(key, load);
  const blocks = EDITION.prices ? [top, briefingBlock(), latest, calendarBlock()] : [briefingBlock(), top, ...(EDITION.widgets ? [priceTable()] : []), filingsBlock(), calendarBlock()];
  return tabbed(blocks, { area: 'news', label: 'News' }).el;
}

/** Opens the stock page for labs that are listed, or a news page for private ones. */
export const openLab = ({ id, ticker }) => go(COMPANIES.some((c) => c.ticker === ticker) ? { page: 'company', id: ticker } : { page: 'lab', id });

export function papersBlock() {
  const block = createBlock({ title: 'Papers' });
  subscribe('papers', (state) => {
    block.setStatus(state);
    if (!state.data) return;
    const items = [...(state.data.hf ?? []).map((p) => ({ ...p, source: 'Hugging Face' })), ...(state.data.arxiv ?? []).map((p) => ({ ...p, source: 'arXiv' }))];
    block.draw(items, () => expandable(items, (p) => story(p), 20));
  });
  return block;
}

export function hackerNewsBlock() {
  const block = createBlock({ title: 'Hacker News' });
  const row = (s) => h('div', { class: 'row' }, h('span', { class: 'time', title: 'Points' }, formatCount(s.points)),
    h('div', {}, extLink(s.url, { class: 'headline' }, s.title), ' ', extLink(s.discussion, { class: 'inline-link' }, `${formatCount(s.comments)} comments`)));
  subscribe('discuss', (state) => {
    block.setStatus(state);
    if (state.data) block.draw(state.data, () => (state.data.length ? expandable(state.data, row, 25) : empty('Nothing about AI in the last day.')));
  });
  return block;
}

function labsPanel() {
  const block = createBlock({ title: 'AI labs' });
  if (!EDITION.pressSearch) { // the labs' own posts, since there is little press coverage to group
    subscribe('labPosts', (state) => {
      block.setStatus(state);
      if (!state.data) return;
      const posts = mergeFeeds(state.data, 30);
      block.draw([posts, dayKey(Date.now())], () => timeline(posts));
    });
    return tabbed([block, papersBlock(), hackerNewsBlock()], { area: 'labs' }).el;
  }
  subscribe('labNews', (state) => {
    block.setStatus(state);
    if (!state.data) return;
    const rows = LABS.flatMap((lab) => (state.data.labs[lab.id] ?? []).filter((i) => trustOf(i.source) > 0).slice(0, 3).map((item) => ({ id: lab.id, name: lab.name, ticker: lab.ticker, item })))
      .sort((a, b) => b.item.ts - a.item.ts).slice(0, 24);
    if (!rows.length) return; // the first feeds are in, but none mentions a lab yet
    const chip = (r) => h('span', { class: 'chip', title: `Open ${r.name}`, onclick: (e) => { e.preventDefault(); openLab(r); } }, r.name);
    block.draw([rows, dayKey(Date.now())], () => timeline(rows.map((r) => ({ ...r.item, lab: r })), (item) => ({ extra: chip(item.lab) })));
  });
  return tabbed([block, papersBlock(), hackerNewsBlock()], { area: 'labs' }).el;
}

export function todayPage() {
  return h('div', { class: `grid home${EDITION.prices ? '' : ' no-prices'}` }, EDITION.prices && moversPanel(), newsPanel(), labsPanel(), deskPanel(currentBriefing));
}
