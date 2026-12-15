import { EDITION } from '../../config/edition.js';
import { COMPANIES, SEGMENTS } from '../../config/companies.js';
import { followed, onFollow } from '../core/following.js';
import { getPref, setPref } from '../core/prefs.js';
import { getState, subscribe } from '../core/scheduler.js';
import { PERIODS, quoteFor } from '../resources.js';
import { h } from '../lib/dom.js';
import { shortDate } from '../lib/explain.js';
import { direction, formatPct, formatPrice } from '../lib/format.js';
import { choice, flash, renderStatus, sparkline } from './parts.js';

const PERIOD_LABELS = { '1D': '1D', '5D': '1W', '1M': '1M', YTD: 'YTD' };

export function createWatchlist(root, onOpen) {
  let period = PERIODS.includes(getPref('period')) ? getPref('period') : '1D';
  const collapsed = new Set(getPref('collapsed', []));
  const status = h('span', { class: 'status' });

  const rows = new Map(COMPANIES.map((c) => {
    const cells = {
      spark: h('span', { class: 'sparkcell' }), px: h('span', { class: 'px' }), pct: h('span', { class: 'pct flat' }),
      next: h('span', { class: 'next' }),
    };
    const el = h('button', { class: 'stock', type: 'button', 'data-ticker': c.ticker, title: `${c.ticker}: ${c.about}`, onclick: () => onOpen(c.ticker) },
      h('span', { class: 'tick' }, c.ticker), h('span', { class: 'name' }, c.name), EDITION.prices ? [cells.spark, cells.px, cells.pct] : cells.next);
    return [c.ticker, { ...cells, el, last: NaN }];
  }));

  const segments = SEGMENTS.map((s) => {
    const members = COMPANIES.filter((c) => c.segment === s.id);
    const avg = h('span', { class: 'avg flat' });
    const list = h('div', {}, members.map((c) => rows.get(c.ticker).el));
    // The public version shows every company, so its segment names are labels, not switches.
    const head = EDITION.store ? h('h3', { class: 'segment-head' }, s.name) : h('button', {
      class: 'segment-head', type: 'button', title: 'Show or hide this segment',
      onclick: () => {
        collapsed.has(s.id) ? collapsed.delete(s.id) : collapsed.add(s.id);
        setPref('collapsed', [...collapsed]);
        sync();
      },
    }, s.name, EDITION.prices && avg);
    const sync = () => {
      if (EDITION.store) return;
      list.hidden = collapsed.has(s.id);
      head.setAttribute('aria-expanded', String(!list.hidden));
    };
    sync();
    return { members, avg, list, head, el: h('div', { class: 'segment' }, head, list) };
  });

  // Followed companies move from their segment to the top.
  const mine = h('div');
  const mineHead = h('h3', { class: 'segment-head' }, 'Following');
  const body = h('div', { class: 'side-scroll' }, EDITION.store && h('div', { class: 'segment' }, mineHead, mine), segments.map((s) => s.el));
  if (EDITION.store) onFollow(() => {
    const chosen = followed().filter((t) => rows.has(t));
    mineHead.hidden = !chosen.length;
    mine.replaceChildren(...chosen.map((t) => rows.get(t).el));
    for (const s of segments) {
      const rest = s.members.filter((c) => !chosen.includes(c.ticker));
      s.list.replaceChildren(...rest.map((c) => rows.get(c.ticker).el));
      s.head.hidden = !rest.length;
    }
  });
  const toggle = choice('Change over', PERIODS.map((p) => ({ id: p, label: PERIOD_LABELS[p] })), period, (p) => {
    period = p;
    setPref('period', p);
    orderedAt = 0;
    draw();
  });
  root.replaceChildren(h('div', { class: 'side-head' }, h('h2', {}, EDITION.prices ? 'Watchlist' : 'Companies'), status, EDITION.prices ? toggle : h('span', { class: 'note' }, 'Next results')), body);

  let orderedAt = 0;
  function draw() {
    // Live prices arrive every second. Rows swap places now and then, and never under the pointer.
    const mayReorder = !orderedAt || (Date.now() - orderedAt > 15_000 && !body.matches(':hover'));
    if (mayReorder && getState('quotes').data) orderedAt = Date.now();
    for (const seg of segments) {
      const quotes = new Map(seg.members.map((c) => [c.ticker, quoteFor(c.ticker, period)]));
      for (const [ticker, q] of quotes) {
        const row = rows.get(ticker);
        const dir = direction(q.pct);
        row.px.textContent = formatPrice(q.price);
        row.pct.textContent = formatPct(q.pct);
        row.pct.className = `pct ${dir}`;
        row.pct.title = q.partial ? 'Listed during this period: change since its first trade' : '';
        row.spark.className = `sparkcell ${dir}`;
        row.spark.replaceChildren(sparkline(q.spark));
        flash(row.px, row.last, q.price);
        row.last = q.price;
      }
      const known = [...quotes.values()].map((q) => q.pct).filter(Number.isFinite);
      const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : NaN;
      seg.avg.textContent = formatPct(avg);
      seg.avg.className = `avg ${direction(avg)}`;

      // Biggest loser first. Symbols without data go last.
      const rank = (t) => (Number.isFinite(quotes.get(t).pct) ? quotes.get(t).pct : Infinity);
      const order = seg.members.map((c) => c.ticker).sort((a, b) => rank(a) - rank(b) || 0);
      if (mayReorder && order.some((t, i) => seg.list.children[i] !== rows.get(t).el)) {
        const focused = document.activeElement;
        seg.list.append(...order.map((t) => rows.get(t).el));
        if (seg.list.contains(focused)) focused.focus({ preventScroll: true });
      }
    }
    const states = [getState('quotes')];
    if (period !== '1D') states.push(getState(`base:${period}`));
    renderStatus(status, ...states);
  }

  // The list is one stop for Tab; Up, Down, Home and End move inside it. Enter opens a row.
  const visible = () => [...body.querySelectorAll('button')].filter((b) => b.offsetParent);
  const rove = (to) => body.querySelectorAll('button').forEach((b) => { b.tabIndex = b === to ? 0 : -1; });
  body.addEventListener('keydown', (e) => {
    const all = visible();
    const at = all.indexOf(document.activeElement);
    const next = { ArrowDown: all[at + 1], ArrowUp: all[at - 1], Home: all[0], End: all.at(-1) }[e.key];
    if (next) { e.preventDefault(); next.focus(); }
  });
  body.addEventListener('focusin', (e) => { if (e.target.matches('button')) rove(e.target); });
  requestAnimationFrame(() => { if (!body.contains(document.activeElement)) rove(body.querySelector('.selected') ?? visible()[0]); });

  /** Without prices, each row shows when the company is likely to report next. */
  function drawDates(state) {
    renderStatus(status, state);
    for (const [ticker, c] of Object.entries(state.data?.companies ?? {})) {
      const row = rows.get(ticker);
      if (!row || !c.next) continue;
      row.next.textContent = Date.parse(c.next) < Date.now() ? 'Due' : `~${shortDate(c.next)}`;
      row.next.title = 'Estimate, from the date it reported a year earlier';
    }
  }

  if (EDITION.prices) subscribe('quotes', draw); else { root.classList.add('no-prices'); subscribe('watch', drawDates); }
  for (const p of PERIODS.slice(1)) subscribe(`base:${p}`, () => p === period && draw());

  return {
    select: (ticker) => rows.forEach((r, t) => {
      r.el.classList.toggle('selected', t === ticker);
      r.el.toggleAttribute('aria-current', t === ticker);
    }),
  };
}
