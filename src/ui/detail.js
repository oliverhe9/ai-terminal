import { COMPANIES, LABS, SEGMENTS } from '../../config/companies.js';
import { CHART_RANGES } from '../../providers/stocks.js';
import { getPref, setPref } from '../core/prefs.js';
import { countNew } from '../core/visits.js';
import { setActive, subscribe } from '../core/scheduler.js';
import { defineChart, defineCompanyNews, defineLabNews, quoteFor } from '../resources.js';
import { h } from '../lib/dom.js';
import { direction, formatChange, formatPct, formatPrice, pctChange } from '../lib/format.js';
import { choice, createPanel, flash, newsRow } from './parts.js';

/** Where a price sits between a low and a high. */
function rangeBar(label, low, high, price) {
  const known = Number.isFinite(low) && Number.isFinite(high);
  const at = known && high > low ? Math.min(100, Math.max(0, (price - low) / (high - low) * 100)) : null;
  return h('div', { class: 'range' }, h('span', {}, label), h('b', {}, known ? formatPrice(low) : '—'),
    h('span', { class: 'bar' }, at != null && h('i', { style: `left:${at}%` })), h('b', {}, known ? formatPrice(high) : '—'));
}

/** Company and lab pages. They replace the panel grid until closed. */
export function createDetail({ root, grid, onChange }) {
  let cleanup = [];
  let returnFocus = null;

  /** Subscribes while the page is open, and stops refreshing the data once it closes. */
  function follow(key, fn) {
    const stop = subscribe(key, fn);
    setActive(key, true);
    return () => { stop(); setActive(key, false); };
  }

  function reset() {
    cleanup.forEach((fn) => fn());
    cleanup = [];
  }

  function close() {
    if (root.hidden) return;
    reset();
    root.hidden = true;
    root.replaceChildren();
    grid.hidden = false;
    onChange(null);
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }

  function show(head, body, newsOnly) {
    if (root.hidden) returnFocus = document.activeElement;
    root.classList.toggle('news-only', newsOnly);
    root.replaceChildren(head, h('div', { class: 'detail-body' }, body));
    root.hidden = false;
    grid.hidden = true;
  }

  const backButton = () => h('button', { class: 'back', type: 'button', onclick: close, title: 'Back to the dashboard (Esc)' }, '← Esc');

  function newsPanel(key) {
    const panel = createPanel({ title: 'Recent News' });
    cleanup.push(follow(key, (state) => {
      panel.setStatus(state);
      if (!state.data) return;
      panel.setNew(countNew(state.data));
      panel.setRows(state.data, (i) => newsRow(i), 'No recent headlines.');
    }));
    return panel.el;
  }

  function openCompany(ticker) {
    const company = COMPANIES.find((c) => c.ticker === ticker);
    if (!company) return;
    reset();

    const where = h('span', { class: 'where' }, SEGMENTS.find((s) => s.id === company.segment)?.name);
    const big = h('div', { class: 'big' });
    const move = h('div');
    const ranges = h('div', { class: 'ranges' });
    const head = h('header', { class: 'detail-head' }, backButton(),
      h('div', { class: 'who' }, h('h1', {}, company.name, h('span', { class: 'sym' }, ticker), where), h('p', {}, company.about)),
      ranges, h('div', { class: 'quote' }, big, move));

    let meta = null;
    let last = NaN;
    const drawHead = () => {
      const q = quoteFor(ticker, '1D');
      big.textContent = formatPrice(q.price);
      move.textContent = `${formatChange(q.price - q.base)}  ${formatPct(q.pct)}`;
      move.className = `move ${direction(q.pct)}`;
      flash(big, last, q.price);
      last = q.price;
      ranges.replaceChildren(rangeBar('Day', meta?.dayLow, meta?.dayHigh, q.price), rangeBar('52W', meta?.yearLow, meta?.yearHigh, q.price));
    };

    const names = Object.keys(CHART_RANGES);
    let range = names.includes(getPref('range')) ? getPref('range') : '1D';
    const rangeMove = h('span', { class: 'range-move' });
    const chartPanel = createPanel({
      title: 'Price',
      tools: choice('seg', 'Chart range', names.map((n) => ({ id: n, label: n })), range, (r) => {
        range = r;
        setPref('range', r);
        followChart();
      }),
    });
    chartPanel.heading.after(rangeMove);
    const canvas = h('div', { class: 'chart' });
    const message = h('div', { class: 'chart-message' }, 'Loading chart');
    chartPanel.body.replaceWith(h('div', { class: 'chart-box' }, canvas, message));

    let chart = null;
    let open = true;
    let stopChart = () => {};
    async function followChart() {
      stopChart();
      const wanted = range;
      const { priceChart } = await import('./chart.js');
      if (!open || wanted !== range) return; // closed, or another range was picked meanwhile
      chart ??= priceChart(canvas);
      let fitted = false;
      stopChart();
      stopChart = follow(defineChart(ticker, range), (state) => {
        chartPanel.setStatus(state);
        canvas.style.visibility = state.data ? '' : 'hidden';
        message.hidden = Boolean(state.data);
        rangeMove.textContent = '';
        if (!state.data) {
          message.textContent = state.error ? 'Chart unavailable. Retrying.' : 'Loading chart';
          return;
        }
        const { points, base, sinceListing } = state.data;
        meta = state.data.meta;
        where.textContent = [SEGMENTS.find((s) => s.id === company.segment)?.name, meta.exchange, meta.currency].filter(Boolean).join(' · ');
        chart.draw(state.data, !fitted);
        fitted = true;
        const pct = pctChange(points.at(-1).value, base);
        rangeMove.textContent = `${formatPct(pct)} ${sinceListing ? 'since listing' : wanted}`;
        rangeMove.className = `range-move ${direction(pct)}`;
        drawHead();
      });
    }

    show(head, [chartPanel.el, newsPanel(defineCompanyNews(ticker))], false);
    cleanup.push(() => { open = false; stopChart(); chart?.destroy(); });
    cleanup.push(subscribe('quotes', drawHead));
    followChart();
    onChange(ticker);
  }

  function openLab(id) {
    const lab = LABS.find((l) => l.id === id);
    if (!lab) return;
    if (lab.ticker && COMPANIES.some((c) => c.ticker === lab.ticker)) {
      openCompany(lab.ticker);
      return;
    }
    reset();
    const head = h('header', { class: 'detail-head' }, backButton(),
      h('div', { class: 'who' }, h('h1', {}, lab.name), h('p', {}, lab.about)));
    show(head, [newsPanel(defineLabNews(id))], true);
    onChange(null);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) close();
  });

  return { openCompany, openLab, close };
}
