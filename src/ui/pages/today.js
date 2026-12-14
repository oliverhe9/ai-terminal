// The home page: movers, filings, news, AI labs and the learning desk, all on one screen.
import { COMPANIES, INDICES, LABS, SEGMENTS } from '../../../config/companies.js';
import { FEED_LIMITS } from '../../../config/sources.js';
import { DEFAULT_TOPIC, TOPICS } from '../../../config/topics.js';
import { mergeFeeds } from '../../../providers/feeds.js';
import { newYork } from '../../core/market.js';
import { getPref, setPref } from '../../core/prefs.js';
import { follow, getState, subscribe } from '../../core/scheduler.js';
import { loadDaily, onWritten } from '../../core/written.js';
import { classify, compileTopics } from '../../lib/classify.js';
import { dedupe } from '../../lib/dedupe.js';
import { extLink, h } from '../../lib/dom.js';
import { shortDate } from '../../lib/explain.js';
import { direction, formatCount, formatPct } from '../../lib/format.js';
import { explainMove, rankStories, trustOf } from '../../lib/rank.js';
import { defineCompanyNews, quoteFor, ranked, segmentMove } from '../../resources.js';
import { deskPanel } from '../desk.js';
import { choice, createBlock, expandable, story, tabbed } from '../parts.js';
import { go } from '../router.js';

const PERIODS = [{ id: '1D', label: '1D' }, { id: '5D', label: '1W' }, { id: '1M', label: '1M' }];
const LOOKBACK_DAYS = { '1D': 4, '5D': 8, '1M': 32 };
const PER_SIDE = 5;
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
  return together ? `No single catalyst in coverage. ${segment.name} peers ${formatPct(group)}` : 'No clear catalyst in coverage';
}

function moversPanel() {
  const saved = getPref('movers');
  let period = PERIODS.some((p) => p.id === saved) ? saved : '1D';
  const block = createBlock({
    title: 'Movers', area: 'movers',
    tools: choice('Time period', PERIODS, period, (p) => { period = p; setPref('movers', p); update(); }),
  });
  const following = new Map(); // ticker -> stop
  let rows = [];

  const row = ({ company, pct, reason }) => h('button', { class: 'mover', type: 'button', 'data-ticker': company.ticker, title: company.name, onclick: () => go({ page: 'company', id: company.ticker }) },
    h('span', { class: `pct ${direction(pct)}` }, formatPct(pct)), h('span', { class: 'tick' }, company.ticker),
    reason ? h('span', {}, reason.title, ' ', h('i', {}, reason.source)) : h('span', { class: 'quiet' }, groupNote(company, pct, period)));

  function draw() {
    const used = new Set(); // one article should not explain every row
    const shown = rows.map(({ company, pct }) => {
      const news = getState(`company:${company.ticker}`).data ?? [];
      const reason = explainMove(news, pct, { maxAgeDays: LOOKBACK_DAYS[period] }).find((a) => !used.has(a.title));
      if (reason) used.add(reason.title);
      return { company, pct, reason: reason && { title: reason.title, source: reason.source } };
    });
    block.draw([shown, tape(period)], ([list, groups]) => [
      h('div', { class: 'tape' }, groups.map(([name, pct]) => h('span', {}, name, ' ', h('span', { class: direction(pct) }, formatPct(pct))))),
      ...list.map(row),
    ]);
  }

  /** Works out who moved most, and follows the news for those companies only. */
  function update() {
    const quotes = getState('quotes');
    block.setStatus(quotes);
    const all = ranked(period);
    if (!all.length) return;
    const last = Math.max(...Object.values(quotes.data).map((q) => q.time ?? 0));
    block.setNote(period !== '1D' ? '' : newYork(last).date === newYork(Date.now()).date ? 'today' : `${dayName.format(last)} close`);
    const up = all.filter((q) => q.pct > 0).slice(0, PER_SIDE);
    const down = all.filter((q) => q.pct < 0).slice(-PER_SIDE);
    rows = [...up, ...down].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
    const wanted = new Set(rows.map((q) => q.company.ticker));
    for (const [ticker, stop] of following) if (!wanted.has(ticker)) { stop?.(); following.delete(ticker); }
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

/** New 10-Ks, 10-Qs and 8-Ks across the watchlist, and who is likely to report next. */
function filingsPanel() {
  const latest = createBlock({ title: 'SEC filings' });
  const calendar = createBlock({ title: 'Earnings dates' });
  const isKey = (f) => f.results || /^(10|20)-/.test(f.form);
  subscribe('watch', (state) => {
    latest.setStatus(state);
    calendar.setStatus(state);
    if (!state.data) return;
    const all = Object.entries(state.data.companies);
    const rows = all.flatMap(([ticker, c]) => c.filings.map((f) => ({ ...f, ticker }))).sort((a, b) => b.filed.localeCompare(a.filed)).slice(0, 80);
    latest.draw(rows, () => (rows.length ? expandable(rows, (f) => extLink(f.url, { class: `filing${isKey(f) ? ' key' : ''}` },
      h('span', { class: 'time' }, shortDate(f.filed)), h('span', { class: 'tick' }, f.ticker), h('span', { class: 'form' }, f.form), h('span', { class: 'what' }, f.what)), 30) : empty('No filings in the last 45 days.')));

    const due = all.filter(([, c]) => c.next).map(([ticker, c]) => ({ ticker, next: c.next })).sort((a, b) => a.next.localeCompare(b.next));
    calendar.draw(due, () => [empty('Estimates, from the date each company reported a year earlier.'),
      ...due.map(({ ticker, next }) => h('button', { class: 'filing own', type: 'button', onclick: () => go({ page: 'company', id: ticker }) },
        h('span', { class: 'time' }, Date.parse(next) < Date.now() ? 'Due' : `~${shortDate(next)}`), h('span', { class: 'tick' }, ticker), h('span', { class: 'what' }, COMPANIES.find((c) => c.ticker === ticker)?.name)))]);
  });
  return tabbed([latest, calendar], { area: 'filings' }).el;
}

/** Today's briefing, or null once it is too old to be useful. */
export async function currentBriefing() {
  const daily = await loadDaily();
  return daily && Date.now() - Date.parse(daily.updated) < BRIEFING_MAX_AGE ? daily : null;
}

function briefingBlock() {
  const block = createBlock({ title: 'Briefing' });
  onWritten(async () => {
    const daily = await currentBriefing();
    block.draw([daily], () => (daily ? daily.items.map((i) => h('article', { class: 'brief-item' }, h('h3', {}, i.headline), h('p', {}, i.what),
    h('p', {}, h('b', {}, 'Read-through'), i.why),
    h('p', {}, i.links.map((l, n) => [n > 0 && ', ', extLink(l.url, { class: 'inline-link' }, l.title)])))) : empty('No briefing in the last 60 hours.')));
  });
  return block;
}

function newsPanel() {
  let topic = 'all';
  let stories = [];
  const top = createBlock({
    title: 'Top news',
    tools: choice('Topic', [{ id: 'all', label: 'All' }, ...TOPICS], topic, (id) => { topic = id; draw(); }),
  });
  const latest = createBlock({ title: 'Latest' });
  function draw() {
    const shown = stories.filter((s) => topic === 'all' || s.topics.includes(topic)).slice(0, 60);
    top.draw([topic, shown], () => (shown.length ? expandable(shown, (s) => story(s), 30) : empty('Nothing recent on this topic.')));
    const byTime = [...stories].sort((a, b) => b.ts - a.ts).slice(0, 80);
    latest.draw(byTime, () => expandable(byTime, (s) => story(s), 40));
  }
  function load() {
    const states = [getState('news'), getState('labPosts')];
    top.setStatus(...states);
    latest.setStatus(...states);
    if (!states.some((s) => s.data)) return;
    const merged = states.flatMap((s) => (s.data ? mergeFeeds(s.data, FEED_LIMITS.maxAgeDays) : [])).sort((a, b) => b.ts - a.ts);
    stories = rankStories(dedupe(merged)).map((s) => ({ ...s, topics: classify(s.title, topics, DEFAULT_TOPIC[s.category]) }));
    draw();
  }
  subscribe('news', load);
  subscribe('labPosts', load);
  return tabbed([top, briefingBlock(), latest], { area: 'news', label: 'News' }).el;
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
  subscribe('labNews', (state) => {
    block.setStatus(state);
    if (!state.data) return;
    const rows = LABS.flatMap((lab) => (state.data.labs[lab.id] ?? []).filter((i) => trustOf(i.source) > 0).slice(0, 3).map((item) => ({ id: lab.id, name: lab.name, ticker: lab.ticker, item })))
      .sort((a, b) => b.item.ts - a.item.ts).slice(0, 24);
    const chip = (r) => h('span', { class: 'chip', title: `Open ${r.name}`, onclick: (e) => { e.preventDefault(); openLab(r); } }, r.name);
    block.draw(rows, () => rows.map((r) => story(r.item, { extra: chip(r) })));
  });
  return tabbed([block, papersBlock(), hackerNewsBlock()], { area: 'labs' }).el;
}

export function todayPage() {
  return h('div', { class: 'grid home' }, moversPanel(), filingsPanel(), newsPanel(), labsPanel(), deskPanel(currentBriefing));
}
