// A company's page: one screen of panels covering the move, the quarter, guidance, filings and news.
import { EDITION } from '../../../config/edition.js';
import { COMPANIES, INDICES, LABS, SEGMENTS } from '../../../config/companies.js';
import { CHART_RANGES } from '../../../providers/stocks.js';
import { followed, toggleFollow } from '../../core/following.js';
import { getPref, setPref } from '../../core/prefs.js';
import { follow, getState } from '../../core/scheduler.js';
import { h, extLink } from '../../lib/dom.js';
import { describeMove, describeResults, longDate, shortDate } from '../../lib/explain.js';
import { direction, formatPct, formatPrice, pctChange } from '../../lib/format.js';
import { reportedSince, trackRecord } from '../../lib/guidance.js';
// Chart times are dates (SEC closes) or seconds (live prices).
const isoOf = (t) => (typeof t === 'number' ? new Date(t * 1000).toISOString() : t);
import { explainMove, rankStories } from '../../lib/rank.js';
import { companyFor, currentStatus, defineChart, defineCompanyNews, defineFilings, defineLabNews, defineReleases, quoteFor, quoteKey, segmentMove } from '../../resources.js';
import { createExplainer } from '../glossary.js';
import { priceWidget } from '../tradingview.js';
import { aiNote, choice, createBlock, expandable, flash, story, tabbed } from '../parts.js';
import { go, goHome } from '../router.js';
import { balanceTable, changesList, releaseView, resultsTable, revenueBars, trackTable, varianceNotes, writtenTable } from './results.js';

// Roughly how many days each chart range covers, for moving to the next one when zooming out.
const RANGE_DAYS = { '1D': 1, '5D': 7, '1M': 31, '6M': 183, YTD: (Date.now() - Date.UTC(new Date().getFullYear(), 0, 1)) / 86_400_000, '1Y': 366, ALL: 400, '5Y': 1830, MAX: Infinity };
const empty = (text) => h('p', { class: 'empty' }, text);
export const backButton = () => h('button', { class: 'back', type: 'button', onclick: goHome }, '← Home');

function followButton(ticker) {
  const button = h('button', { class: 'back push', type: 'button', onclick: () => { toggleFollow(ticker); draw(); } });
  const draw = () => {
    const on = followed().includes(ticker);
    button.textContent = on ? 'Following' : 'Follow';
    button.setAttribute('aria-pressed', String(on));
  };
  draw();
  return button;
}

/** Remembers everything a page follows, so closing the page stops all of it. */
function createPage() {
  const closers = [];
  let open = true;
  return {
    follow: (key, fn) => { if (open) closers.push(follow(key, fn)); },
    onClose: (fn) => closers.push(fn),
    close: () => { open = false; closers.forEach((fn) => fn()); },
  };
}

function pricePanel(ticker, page) {
  const names = Object.keys(CHART_RANGES);
  let range = names.includes(getPref('range')) ? getPref('range') : EDITION.prices ? '1M' : 'ALL';
  const canvas = h('div', { class: 'chart' });
  const message = h('div', { class: 'chart-message' }, 'Loading chart');
  const facts = h('div', { class: 'facts' });
  const buttons = choice('Chart range', names.map((n) => ({ id: n, label: n })), range, (r) => { setPref('range', r); show(r); });
  const block = createBlock({ title: EDITION.prices ? 'Price' : 'SEC closes', area: 'price-panel', tools: buttons });
  block.draw(1, () => h('div', { class: 'chart-fill' }, h('div', { class: 'chart-box', title: 'Scroll to zoom out to longer ranges. Drag to move. Right-click and drag to measure a change.' }, canvas, message), facts));
  let chart = null;
  let open = true;
  let stop = () => {};

  /** Zooming out far enough shows the whole of the next longer range: 5D, 1M, 6M, 1Y, 5Y, MAX. */
  function zoomOut() {
    const now = getState(`chart:${ticker}:${range}`).data;
    const next = names.find((n) => n !== 'YTD' && RANGE_DAYS[n] > RANGE_DAYS[range]);
    if (next && now && !now.sinceListing) show(next, 'next');
  }

  /** Dragging past the oldest price loads a longer range and keeps the view. */
  function widen(view) {
    const longer = names.filter((n) => n !== 'YTD' && RANGE_DAYS[n] > RANGE_DAYS[range]);
    const next = longer.find((n) => RANGE_DAYS[n] * 86_400 > view.seconds * 0.9) ?? longer.at(-1);
    if (!next || getState(`chart:${ticker}:${range}`).data?.sinceListing) return;
    show(next, view);
  }

  async function show(r = range, view = 'fit') {
    stop();
    range = r;
    for (const b of buttons.children) b.setAttribute('aria-pressed', String(b.dataset.id === r));
    const wanted = r;
    const { priceChart } = await import('../chart.js');
    if (!open || wanted !== range) return;
    chart ??= priceChart(canvas, { onPastEdge: widen, onZoomedOut: zoomOut });
    let placed = false;
    stop = follow(defineChart(ticker, range), (state) => {
      // A company with no SEC price file yet is not an outage; the chart says so in words.
      block.setStatus(/No closing prices/.test(state.error) ? { ...state, error: null } : state);
      // While a longer range loads, the old one stays up.
      const waiting = !state.data && view !== 'fit' && !state.error;
      canvas.style.visibility = state.data || waiting ? '' : 'hidden';
      message.hidden = Boolean(state.data) || waiting;
      message.textContent = /No closing prices/.test(state.error) ? 'The SEC has not published prices for this company yet.' : state.error ? 'Chart not available right now' : 'Loading chart';
      if (!state.data) return;
      const { points, base, sinceListing, meta } = state.data;
      chart.draw(state.data, placed ? null : view);
      placed = true;
      const pct = pctChange(points.at(-1).value, base);
      // A summary for screen readers, which cannot read the drawing.
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `Price chart from ${longDate(isoOf(points[0].time))} to ${longDate(isoOf(points.at(-1).time))}: ${points[0].value.toFixed(2)} to ${points.at(-1).value.toFixed(2)}, ${Number.isFinite(pct) ? `${pct >= 0 ? 'up' : 'down'} ${Math.abs(pct).toFixed(1)}%` : 'change unknown'}.`);
      const fact = (label, value, tone) => h('div', { class: tone }, h('span', {}, label), value);
      const fromHigh = pctChange(points.at(-1).value, meta.yearHigh);
      const from = meta.source && h('p', { class: 'source' }, extLink(meta.source.url, { class: 'inline-link' }, meta.source.name), meta.asOf && ', published weeks late', '. Chart by ', extLink('https://www.tradingview.com/', { class: 'inline-link' }, 'TradingView'), '.');
      if (meta.asOf) {
        facts.replaceChildren(fact(`Close, ${shortDate(meta.asOf)}`, formatPrice(points.at(-1).value)), fact(`Since ${shortDate(points[0].time)}`, formatPct(pct), direction(pct)), from);
        return;
      }
      facts.replaceChildren(...[
        fact(sinceListing ? 'Since listing' : wanted, formatPct(pct), direction(pct)),
        fact('Day range', `${formatPrice(meta.dayLow)}–${formatPrice(meta.dayHigh)}`),
        fact('52-week range', `${formatPrice(meta.yearLow)}–${formatPrice(meta.yearHigh)}`),
        fact('vs. 52-week high', formatPct(fromHigh), direction(fromHigh)), from].filter(Boolean));
    });
  }
  page.follow(quoteKey(ticker), () => { if (currentStatus() === 'open') chart?.tick(quoteFor(ticker, '1D').price); });
  page.onClose(() => { open = false; stop(); chart?.destroy(); });
  if (EDITION.widgets) { // the SEC's prices are loaded only if their tab is opened
    block.onShow = () => { if (!chart) show(); };
    return tabbed([priceWidget(companyFor(ticker)), block], { area: 'price-panel', label: 'Price' }).el;
  }
  show();
  return block.el;
}

/** Companies it deals with or competes against. */
function relatedBlock(company, brief) {
  const links = brief?.related ?? COMPANIES.filter((c) => company.segment && c.segment === company.segment && c !== company).slice(0, 6).map((c) => ({ id: c.ticker, how: c.about }));
  const block = createBlock({ title: 'Related' });
  block.draw(1, () => (links.length ? links.map(({ id, how }) => {
    const stock = companyFor(id);
    const lab = LABS.find((l) => l.id === id);
    const { pct } = quoteFor(id, '1D');
    return h('button', { class: 'related', type: 'button', onclick: () => go(stock ? { page: 'company', id } : { page: 'lab', id }) },
      h('span', { class: 'tick' }, stock ? id : lab?.name ?? id), h('span', { class: 'how' }, how), h('span', { class: `num ${direction(pct)}` }, !stock ? 'private' : EDITION.prices ? formatPct(pct) : ''));
  }) : empty('No related companies recorded.')));
  return block;
}

const points = (title, items, explain) => items?.length > 0 && [h('h3', { class: 'sub' }, title), h('ul', { class: 'points' }, items.map((t) => h('li', {}, explain(t))))];

const filingRow = (f) => extLink(f.url, { class: `filing own${f.major || f.results || /^(10|20)-/.test(f.form) ? ' key' : ''}` }, h('span', { class: 'time' }, `${shortDate(f.filed)} ’${f.filed.slice(2, 4)}`), h('span', { class: 'form' }, f.form), h('span', { class: 'what' }, f.what));

/** A company's page. Returns { el, close }. `brief` comes from data/briefs.json, if there is one. */
export function companyPage({ id: ticker }, brief) {
  const company = companyFor(ticker);
  if (!company) return { el: h('div', {}, backButton(), empty('That company is not loaded. Search for it again.')), close() {} };
  const explain = createExplainer();
  const page = createPage();
  const segment = SEGMENTS.find((s) => s.id === company.segment);
  const newsKey = defineCompanyNews(ticker);
  let sec = null; // numbers and filings, once loaded
  let releases = [];

  const price = h('span', { class: 'price' });
  const change = h('span', { class: 'chg' });
  const after = h('span', { class: 'after' });
  const head = h('div', { class: 'company-head' }, backButton(), h('span', { class: 'tick' }, ticker), h('h1', {}, company.name), EDITION.prices && [price, change, after],
    h('span', { class: 'about', title: brief?.business ?? company.about }, brief?.business ?? company.about),
    EDITION.store && followButton(ticker));

  // ---- Analysis: today's move, the quarter from the filings, then the written note
  const analysis = createBlock({ title: 'Analysis', area: 'analysis' });
  let last = NaN;
  const moveEl = h('p', { class: 'prose' });
  function drawAnalysis() {
    const q = quoteFor(ticker, '1D');
    price.textContent = formatPrice(q.price);
    change.textContent = formatPct(q.pct);
    change.className = `chg ${direction(q.pct)}`;
    const later = getState(quoteKey(ticker)).data?.[ticker]?.after;
    after.textContent = later ? `After hours ${formatPrice(later.price)} ${formatPct(later.pct)}` : '';
    flash(price, last, q.price);
    last = q.price;
    const news = getState(newsKey);
    analysis.setStatus(news);
    const move = describeMove({
      name: ticker, pct: q.pct, group: company.segment ? segmentMove(company.segment, '1D', ticker) : NaN, groupName: segment?.name, market: quoteFor(INDICES[0].ticker, '1D').pct,
    });
    const why = news.data ? explainMove(news.data, q.pct).slice(0, 3) : null;
    const fin = sec?.financials;
    const newer = newerResults();
    const recent = (sec?.filings ?? []).slice(0, 5);
    moveEl.textContent = move;
    analysis.draw([why, fin?.rows.at(-1), newer, releases[0]?.id, recent], () => h('div', { class: 'pad' },
      EDITION.prices && [h('h3', { class: 'sub' }, 'Last session'), moveEl],
      EDITION.prices && why?.length > 0 && h('div', { class: 'bleed' }, why.map((a) => story(a))),
      brief?.events?.length > 0 && [h('h3', { class: 'sub' }, 'Key events'), h('ul', { class: 'points' }, brief.events.map((e) => h('li', {}, h('b', { class: 'num' }, `${shortDate(e.date)} `), explain(e.what), ' ', extLink(e.url, { class: 'inline-link' }, e.source))))],
      fin && [h('h3', { class: 'sub' }, `${fin.period === 'year' ? 'Fiscal year' : 'Quarter'} to ${longDate(fin.rows.at(-1).end)}`), h('p', { class: 'prose' }, describeResults(fin))],
      recent.length > 0 && [h('h3', { class: 'sub' }, 'Recent filings'), h('div', { class: 'bleed' }, recent.map(filingRow))],
      newer && h('p', { class: 'flag' }, 'New results are out. The figures and release on this page are current; the written note below covers the quarter before and is due for a refresh.'),
      newer && releases[0]?.highlights.length > 0 && points('From the new release', releases[0].highlights.slice(0, 5), (t) => t),
      brief && [
        aiNote(), h('h3', { class: 'sub' }, newer ? `Previous note, ${brief.quarter}` : 'Takeaways'), brief.summary.map((t) => h('p', { class: 'prose' }, explain(t))),
        points('Drivers', brief.drivers, explain), points('Implications', brief.meaning, explain), points('Watch', brief.watch, explain),
        h('p', { class: 'foot' }, `Written ${longDate(brief.written)} from ${brief.basis ?? 'the results release, SEC data and press reports'}. `, brief.source && extLink(brief.source, { class: 'inline-link' }, 'Source release'))]));
  }

  /** True when the company has reported a later period than its note covers. */
  function newerResults() {
    if (!brief || !sec) return false;
    return Boolean(reportedSince(brief.covers, sec.filings)) || (sec.financials?.rows.at(-1).end ?? '') > brief.covers;
  }

  // ---- Numbers, guidance, releases
  const financials = createBlock({ title: 'Financials' });
  const balance = createBlock({ title: 'Balance sheet' });
  const guidance = createBlock({ title: 'Guide vs. actual' });
  const release = createBlock({ title: 'Latest release' });
  const changes = createBlock({ title: 'What changed' });

  function drawNumbers(state) {
    for (const b of [financials, balance]) b.setStatus(state);
    if (!state.data) return;
    const { financials: fin, latestReport } = state.data;
    financials.draw([fin, latestReport], () => (fin ? [
      revenueBars(fin),
      latestReport?.period > fin.rows.at(-1).end && h('p', { class: 'empty' }, `The report for ${longDate(latestReport.period)} is out; the SEC has not published its data yet. `, extLink(latestReport.url, { class: 'inline-link' }, 'Open it')),
      resultsTable(fin),
      fin.period === 'year' && empty('Foreign filer: the SEC publishes structured data for annual reports only.')]
      : empty('No structured financial data on file with the SEC yet.')));
    balance.draw(fin?.balance ?? [], (rows) => (rows.length ? [balanceTable(rows, fin.currency),
      empty('RPO and deferred revenue lead reported revenue. Inventory growing faster than sales can signal slower demand or a product ramp.')] : empty('No balance sheet data in structured form.')));
    if (brief?.changes) changes.draw(1, () => changesList(brief.changes, explain));
  }

  function drawGuidance(state) {
    guidance.setStatus(state);
    release.setStatus(state);
    const rows = sec?.financials?.period === 'quarter' && sec.financials.currency === 'USD' ? sec.financials.rows : [];
    const record = rows.length ? trackRecord(releases, rows) : [];
    const past = brief?.guidance?.past ?? [];
    const newer = newerResults();
    const loaded = Boolean(state.data || state.error);
    guidance.draw([record, newer, releases[0]?.id, loaded], () => {
      const outlook = releases[0]?.guidance.filter((l) => l.length > 25).slice(0, 5) ?? [];
      const parts = [
        !newer && brief?.guidance?.next && h('div', { class: 'pad' }, h('h3', { class: 'sub' }, `Guide for ${brief.guidance.next.period}`), h('p', { class: 'prose' }, explain(brief.guidance.next.said))),
        !newer && brief?.guidance?.note && h('div', { class: 'pad' }, h('p', { class: 'prose' }, explain(brief.guidance.note))),
        newer && outlook.length > 0 && h('div', { class: 'pad' }, points('New guide, from the release', outlook, (t) => t)),
        record.length > 0 && trackTable(record),
        !record.length && past.length > 0 && writtenTable(past, explain),
        past.length > 0 && h('div', { class: 'pad' }, h('h3', { class: 'sub' }, 'What drove the variance'), varianceNotes(past, explain)),
      ].filter(Boolean);
      return parts.length ? parts : empty(loaded ? 'No quarterly guidance found in its releases.' : 'Reading its releases…');
    });
    if (state.data) {
      release.draw(releases[0] ?? null, (r) => (r && (r.highlights.length || r.guidance.length) ? releaseView(r)
        : r ? h('p', { class: 'empty' }, 'This release could not be read automatically. ', extLink(r.url, { class: 'inline-link' }, 'Open it on sec.gov'))
          : empty('No earnings release on file with the SEC in a readable form. The Filings tab has every report.')));
    }
    drawAnalysis();
  }

  // ---- News and filings
  const news = createBlock({ title: 'News' });
  const filings = createBlock({ title: 'Filings' });
  const drawNews = (state) => {
    drawAnalysis();
    news.setStatus(state);
    if (!state.data) return;
    const best = rankStories(state.data, { perOutlet: 2 }).slice(0, 4);
    const rest = state.data.filter((i) => !best.includes(i));
    news.draw(state.data, () => (state.data.length ? [best.length > 0 && h('h3', { class: 'sub group' }, 'Most relevant'), ...best.map((s) => story(s)),
      h('h3', { class: 'sub group' }, 'Newest first'), ...expandable(rest, (s) => story(s), 25)] : empty(EDITION.pressSearch ? 'No recent articles from trusted outlets.' : `None of the headlines loaded so far names ${company.name}.`)));
  };
  let following = false;
  const drawFilings = (state) => {
    filings.setStatus(state);
    if (state.data) {
      sec = state.data;
      const report = (form) => sec.filings.find((f) => f.form === form);
      const newest = [report('10-Q'), report('10-K'), report('20-F'), sec.filings.find((f) => f.results)].filter(Boolean).sort((a, b) => b.filed.localeCompare(a.filed));
      filings.draw(sec.filings, () => (sec.filings.length ? [h('h3', { class: 'sub group' }, 'Latest reports'), newest.map(filingRow), h('h3', { class: 'sub group' }, 'All filings'), ...expandable(sec.filings, filingRow, 24)] : empty('No filings found.')));
      if (!following) { // the releases need the company's SEC number, which comes with the filings
        following = true;
        page.follow(defineReleases(ticker, sec.cik), (s) => { releases = s.data ?? []; drawGuidance(s); });
      }
    }
    drawNumbers(state);
    drawGuidance(following ? getState(`releases:${ticker}`) : state);
  };

  const el = h('div', { class: 'grid company' }, head, analysis.el,
    tabbed([financials, balance], { area: 'numbers' }).el,
    tabbed([guidance, release, ...(brief?.changes ? [changes] : [])], { area: 'guide' }).el,
    pricePanel(ticker, page),
    tabbed([news, filings, relatedBlock(company, brief)], { area: 'more-panel' }).el);
  page.follow(quoteKey(ticker), drawAnalysis);
  page.follow(newsKey, drawNews);
  page.follow(defineFilings(ticker), drawFilings);
  return { el, close: page.close };
}

/** A private lab's page: news only. */
export function labPage({ id }) {
  const lab = LABS.find((l) => l.id === id);
  const page = createPage();
  const best = createBlock({ title: 'Most relevant' });
  const recent = createBlock({ title: 'Newest first' });
  page.follow(defineLabNews(id), (state) => {
    best.setStatus(state);
    recent.setStatus(state);
    if (!state.data) return;
    const top = rankStories(state.data, { perOutlet: 2 }).slice(0, 20);
    best.draw(top, () => (top.length ? top.map((s) => story(s)) : empty('Nothing stands out right now.')));
    recent.draw(state.data, () => (state.data.length ? expandable(state.data, (s) => story(s), 40) : empty('No recent articles from trusted outlets.')));
  });
  return {
    el: h('div', { class: 'grid with-head' }, h('div', { class: 'company-head' }, backButton(), h('h1', {}, lab.name), h('span', { class: 'about' }, `${lab.about ?? ''} Private company, so news only.`.trim())),
      h('div', { class: 'grid pair' }, best.el, recent.el)),
    close: page.close,
  };
}
