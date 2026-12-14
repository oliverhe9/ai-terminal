import { COMPANIES, INDICES, LABS, SEGMENTS } from '../../../config/companies.js';
import { CHART_RANGES } from '../../../providers/stocks.js';
import { getPref, setPref } from '../../core/prefs.js';
import { follow, getState } from '../../core/scheduler.js';
import { h, extLink } from '../../lib/dom.js';
import { describeMove, describeResults, longDate } from '../../lib/explain.js';
import { direction, formatPct, formatPrice, pctChange } from '../../lib/format.js';
import { explainMove, rankStories } from '../../lib/rank.js';
import { companyFor, defineChart, defineCompanyNews, defineFilings, defineLabNews, quoteFor, quoteKey, segmentMove } from '../../resources.js';
import { createExplainer } from '../glossary.js';
import { choice, createBlock, expandable, flash, renderStatus, story } from '../parts.js';
import { go, goHome } from '../router.js';
import { changesBlock, forecastCheck, guidanceBlock, resultsTable, revenueBars } from './results.js';

const SECTIONS = [['overview', 'Overview'], ['results', 'Results and guidance'], ['news', 'News'], ['filings', 'SEC filings']];
const OVER = { '1D': 'in the last session', '5D': 'in a week', '1M': 'in a month', '6M': 'in six months', YTD: 'this year', '1Y': 'in a year', '5Y': 'in five years' };
const MAX_BRIEF_AGE = 120 * 86_400_000;
const ABOUT_RESULTS = /earnings|results|forecast|guidance|outlook|quarter|revenue|profit|estimates/i;

const empty = (text) => h('p', { class: 'empty' }, text);
export const backButton = () => h('button', { class: 'back', type: 'button', onclick: goHome }, '← Back to home');

/** Remembers everything a page follows, so closing the page stops all of it. */
function createPage() {
  const closers = [];
  return {
    follow: (key, fn) => closers.push(follow(key, fn)),
    onClose: (fn) => closers.push(fn),
    close: () => closers.forEach((fn) => fn()),
  };
}

function priceBlock(ticker, page, onMeta) {
  const names = Object.keys(CHART_RANGES);
  let range = names.includes(getPref('range')) ? getPref('range') : '1M';
  const note = h('span');
  const canvas = h('div', { class: 'chart' });
  const message = h('div', { class: 'chart-message' }, 'Loading chart');
  const status = h('span', { class: 'status' });
  let chart = null;
  let open = true;
  let stop = () => {};

  async function show() {
    stop();
    const wanted = range;
    const { priceChart } = await import('../chart.js');
    if (!open || wanted !== range) return;
    chart ??= priceChart(canvas);
    let fitted = false;
    stop = follow(defineChart(ticker, range), (state) => {
      renderStatus(status, state);
      canvas.style.visibility = state.data ? '' : 'hidden';
      message.hidden = Boolean(state.data);
      message.textContent = state.error ? 'Chart not available right now' : 'Loading chart';
      if (!state.data) { note.textContent = ''; return; }
      const { points, base, sinceListing, meta } = state.data;
      chart.draw(state.data, !fitted);
      fitted = true;
      const pct = pctChange(points.at(-1).value, base);
      note.textContent = `${formatPct(pct)} ${sinceListing ? 'since it listed' : `${OVER[wanted] ?? wanted}`}`;
      note.className = direction(pct);
      onMeta(meta);
    });
  }
  page.onClose(() => { open = false; stop(); chart?.destroy(); });
  show();
  return h('section', { 'aria-label': 'Price chart' }, h('div', { class: 'head' }, h('h2', {}, 'Price'), note, status),
    h('div', { class: 'chart-box' }, canvas, message),
    choice('Chart range', names.map((n) => ({ id: n, label: n })), range, (r) => { range = r; setPref('range', r); show(); }));
}

/** Companies it deals with or competes against. */
function relatedBlock(company, brief) {
  const links = brief?.related ?? COMPANIES.filter((c) => company.segment && c.segment === company.segment && c !== company).slice(0, 5).map((c) => ({ id: c.ticker, how: c.about }));
  const block = createBlock({ title: 'How it connects' });
  block.draw(1, () => (links.length ? links.map(({ id, how }) => {
    const stock = companyFor(id);
    const lab = LABS.find((l) => l.id === id);
    const to = stock ? { page: 'company', id } : { page: 'lab', id };
    return h('button', { class: 'related', type: 'button', onclick: () => go(to) }, h('b', {}, stock?.name ?? lab?.name ?? id), h('span', {}, how));
  }) : empty('No links recorded for this company.')));
  return block.el;
}

const points = (title, items, explain) => items?.length > 0 && h('div', {}, h('h3', { class: 'sub' }, title), h('ul', { class: 'points' }, items.map((t) => h('li', {}, explain(t)))));

/** A company's page. Returns { el, close }. `brief` comes from data/briefs.js, if there is one. */
export function companyPage({ id: ticker }, brief) {
  const company = companyFor(ticker);
  if (!company) return { el: h('div', { class: 'view' }, backButton(), empty('That company is not loaded. Search for it again.')), close() {} };
  const explain = createExplainer();
  const page = createPage();
  const segment = SEGMENTS.find((s) => s.id === company.segment);
  const newsKey = defineCompanyNews(ticker);

  const price = h('span', { class: 'price' });
  const change = h('span', { class: 'chg' });
  const heading = h('div', {}, backButton(),
    h('div', { class: 'company-name' }, h('h1', {}, company.name), h('span', { class: 'quiet' }, ticker), price, change),
    h('p', { class: 'about' }, explain(brief?.business ?? company.about)));

  const panes = Object.fromEntries(SECTIONS.map(([id]) => [id, h('div', { role: 'tabpanel' })]));
  const tabs = SECTIONS.map(([id, label]) => h('button', { type: 'button', role: 'tab', 'data-id': id, onclick: () => pick(id) }, label));
  function pick(id) {
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.id === id));
    for (const [key, el] of Object.entries(panes)) el.hidden = key !== id;
  }
  pick('overview');

  // Why it moved
  const why = createBlock({ title: 'Why it moved', waiting: 'Looking for the story…' });
  let last = NaN;
  function drawMove() {
    const q = quoteFor(ticker, '1D');
    price.textContent = formatPrice(q.price);
    change.textContent = Number.isFinite(q.pct) ? `${formatPct(q.pct)} last session` : '';
    change.className = `chg ${direction(q.pct)}`;
    flash(price, last, q.price);
    last = q.price;
    const news = getState(newsKey);
    why.setStatus(news);
    const sentence = describeMove({
      name: company.name, pct: q.pct, when: 'in the last session',
      group: company.segment ? segmentMove(company.segment, '1D', ticker) : NaN, groupName: segment?.name,
      market: quoteFor(INDICES[0].ticker, '1D').pct,
    });
    const best = news.data ? explainMove(news.data, q.pct).slice(0, 3) : null;
    if (!sentence && !best) return;
    why.draw([sentence, best], () => [
      sentence && h('p', { class: 'prose', style: 'margin:14px 0 6px' }, sentence),
      ...(best ?? []).map((a) => story(a, { summary: false })),
      best?.length === 0 && empty('No recent headline explains this move. The articles further down may still help.'),
    ]);
  }

  // The last quarter, written from the filings
  const stale = h('p', { class: 'flag', hidden: true });
  const quarter = brief && createBlock({ title: 'The last quarter in short', note: brief.quarter });
  quarter?.draw(1, () => [stale,
    ...brief.summary.map((t, i) => h('p', { class: 'prose', style: i ? '' : 'margin-top:14px' }, explain(t))),
    forecastCheck(brief.guidance, () => pick('results')),
    points('What drove it', brief.drivers, explain), points('What it means', brief.meaning, explain), points('What to watch', brief.watch, explain),
    h('p', { class: 'by', style: 'margin-top:12px' }, `Written ${longDate(brief.written)} from ${brief.basis ?? 'its results release, SEC data and press reports'}. `, brief.source && extLink(brief.source, { class: 'inline-link' }, 'Read the original'))]);

  /** Summaries are written by hand, so say so when they no longer match the latest report. */
  function checkAge(newestPeriod, filings) {
    const results = filings.find((f) => f.results && f.filed > brief.written);
    const old = Date.now() - Date.parse(brief.written) > MAX_BRIEF_AGE;
    if (newestPeriod <= brief.covers && !results && !old) return;
    stale.hidden = false;
    stale.textContent = newestPeriod > brief.covers || results
      ? 'It has reported new results since this was written, so this summary and the forecast table are out of date. “The numbers” under Results and guidance come straight from the SEC and are current.'
      : 'This was written more than four months ago, so treat it as background.';
  }

  // News
  const reading = createBlock({ title: 'Best to read first' });
  const recent = createBlock({ title: 'Everything recent', note: 'Newest first, trusted outlets only' });
  const coverage = createBlock({ title: 'Reporting on its results' });
  const drawNews = (state) => {
    drawMove();
    for (const b of [reading, recent, coverage]) b.setStatus(state);
    if (!state.data) return;
    const shown = new Set(explainMove(state.data, quoteFor(ticker, '1D').pct).slice(0, 3).map((i) => i.url));
    const top = rankStories(state.data.filter((i) => !shown.has(i.url)), { perOutlet: 2 }).slice(0, 6);
    reading.draw(top, () => (top.length ? top.map((s) => story(s)) : empty('Nothing stands out right now.')));
    recent.draw(state.data, () => (state.data.length ? expandable(state.data, (s) => story(s), 25) : empty('No recent articles from trusted outlets.')));
    const results = state.data.filter((i) => ABOUT_RESULTS.test(i.title)).slice(0, 8);
    coverage.draw(results, () => (results.length ? results.map((s) => story(s)) : empty('No recent articles about its results.')));
  };

  // Results and filings
  const numbers = createBlock({ title: 'The numbers', note: 'From its SEC filings' });
  const filings = createBlock({ title: 'Filings', note: 'Opens on sec.gov' });
  const drawFilings = (state) => {
    numbers.setStatus(state);
    filings.setStatus(state);
    if (!state.data) return;
    const { financials: fin, filings: all, latestReport } = state.data;
    const newestNumbers = fin?.rows.at(-1).end ?? '';
    numbers.draw([fin, latestReport], () => (fin ? [
      h('p', { class: 'prose', style: 'margin-top:14px' }, describeResults(company.name, fin)),
      fin.period === 'year' && h('p', { class: 'flag' }, 'This company is based outside the US, so the SEC only publishes its yearly numbers in this form.'),
      latestReport?.period > newestNumbers && h('p', { class: 'flag' }, `A newer report (to ${longDate(latestReport.period)}) is out, but its numbers are not in the SEC’s data yet. `, extLink(latestReport.url, { class: 'inline-link' }, 'Open the report')),
      revenueBars(fin), resultsTable(fin, explain)]
      : empty('The SEC has no numbers for this company in a form the app can read.')));
    filings.draw(all, () => (all.length ? expandable(all, (f) => extLink(f.url, { class: 'filing' }, h('span', { class: 'quiet' }, longDate(f.filed)), h('span', {}, f.form), h('span', {}, f.what)), 22) : empty('No filings found.')));
    if (brief) checkAge([latestReport?.period ?? '', newestNumbers].sort().at(-1), all);
  };

  // Side column
  const facts = h('div');
  const priceEl = priceBlock(ticker, page, (meta) => {
    const rows = [['Last session', `${formatPrice(meta.dayLow)} to ${formatPrice(meta.dayHigh)}`], ['Past year', `${formatPrice(meta.yearLow)} to ${formatPrice(meta.yearHigh)}`], ['Group', segment?.name]].filter((r) => r[1]);
    facts.replaceChildren(h('table', { class: 'facts' }, h('tbody', {}, rows.map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b))))));
  });

  panes.overview.append(h('div', { class: 'company-top' },
    h('div', {}, why.el, quarter?.el, reading.el),
    h('div', { class: 'company-side' }, priceEl, facts, relatedBlock(company, brief))));
  panes.results.append(...[brief?.guidance && guidanceBlock(brief.guidance, explain), brief?.changes && changesBlock(brief.changes, explain), numbers.el, coverage.el].filter(Boolean));
  panes.news.append(recent.el);
  panes.filings.append(h('p', { class: 'prose', style: 'margin-bottom:16px' }, 'The 10-K is the full yearly report and the 10-Q is the quarterly one. An 8-K announces something that could not wait, such as results.'), filings.el);

  page.follow(quoteKey(ticker), drawMove);
  page.follow(newsKey, drawNews);
  page.follow(defineFilings(ticker), drawFilings);
  return { el: h('div', { class: 'view' }, heading, h('div', { class: 'sections', role: 'tablist' }, tabs), Object.values(panes)), close: page.close };
}

/** A private lab's page: news only. */
export function labPage({ id }) {
  const lab = LABS.find((l) => l.id === id);
  const page = createPage();
  const best = createBlock({ title: 'Best to read first' });
  const recent = createBlock({ title: 'Everything recent', note: 'Newest first, trusted outlets only' });
  page.follow(defineLabNews(id), (state) => {
    best.setStatus(state);
    recent.setStatus(state);
    if (!state.data) return;
    const top = rankStories(state.data, { perOutlet: 2 }).slice(0, 6);
    best.draw(top, () => (top.length ? top.map((s) => story(s)) : empty('Nothing stands out right now.')));
    recent.draw(state.data, () => (state.data.length ? expandable(state.data, (s) => story(s), 25) : empty('No recent articles from trusted outlets.')));
  });
  return {
    el: h('div', { class: 'view' }, backButton(), h('div', { class: 'company-name' }, h('h1', {}, lab.name)),
      h('p', { class: 'about', style: 'margin-bottom:28px' }, `${lab.about ?? ''} It is a private company with no stock, so this page is news only.`.trim()),
      h('div', { class: 'halves' }, best.el, recent.el)),
    close: page.close,
  };
}
