// The "Results and guidance" section of a company page.
import { extLink, h } from '../../lib/dom.js';
import { comparison, growth, longDate, money, monthOf, share, symbolOf } from '../../lib/explain.js';
import { direction } from '../../lib/format.js';
import { createBlock } from '../parts.js';

// label, field, explanation, kind
const METRICS = [
  ['Revenue', 'revenue', 'Everything customers paid'],
  ['Gross margin', 'grossProfit', 'Share of sales left after making the product', 'share'],
  ['Operating income', 'operatingIncome', 'Profit from running the business'],
  ['Net income', 'netIncome', 'Final profit after all costs and taxes'],
  ['EPS', 'eps', 'Profit per share', 'eps'],
  ['Research', 'research', 'Spent on developing products', 'spending'],
  ['Capex', 'capex', 'Spent on buildings, chips and equipment', 'spending'],
];

export function resultsTable(fin, explain) {
  const { latest, previous, yearAgo } = comparison(fin);
  const columns = [latest, previous, yearAgo].filter(Boolean);
  const base = yearAgo ?? previous;
  const read = (row, key, kind) => (kind === 'share' ? share(row[key], row.revenue) : row[key]);
  const show = (v, kind) => {
    if (!Number.isFinite(v)) return '—';
    if (kind === 'share') return `${v.toFixed(1)}%`;
    if (kind === 'eps') return `${v < 0 ? '−' : ''}${symbolOf(fin.currency)}${Math.abs(v).toFixed(2)}`;
    return money(v, fin.currency);
  };
  function change(key, kind) {
    const now = read(latest, key, kind);
    const then = read(base, key, kind);
    if (!Number.isFinite(now) || !Number.isFinite(then)) return h('td', { class: 'num' }, '—');
    const sign = now >= then ? '+' : '−';
    if (kind === 'share') return h('td', { class: `num ${direction(now - then)}` }, `${sign}${Math.abs(now - then).toFixed(1)} points`);
    if (then <= 0 || now < 0) return h('td', { class: `num ${direction(now - then)}` }, now > then ? 'Better' : 'Worse');
    // Spending more is not good or bad in itself, so it gets no color.
    return h('td', { class: `num ${kind === 'spending' ? '' : direction(now - then)}` }, `${sign}${Math.abs(growth(now, then)).toFixed(0)}%`);
  }
  const yearly = fin.period === 'year';
  const captions = new Map([[latest, 'Latest'], [previous, yearly ? 'Year before' : 'Quarter before'], [yearAgo, 'A year earlier']]);
  return h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', {}),
      columns.map((r) => h('th', { class: 'num' }, `${yearly ? 'Year' : 'Quarter'} to ${monthOf(r.end)}`, h('span', { class: 'sub' }, captions.get(r)))),
      base && h('th', { class: 'num' }, 'Change', h('span', { class: 'sub' }, yearAgo || yearly ? 'In a year' : 'In a quarter')))),
    h('tbody', {}, METRICS.filter(([, key]) => columns.some((c) => Number.isFinite(c[key]))).map(([label, key, help, kind]) => h('tr', {},
      h('td', {}, explain(label), h('span', { class: 'sub' }, help)),
      columns.map((c) => h('td', { class: `num${c === latest ? ' now' : ''}` }, show(read(c, key, kind), kind))),
      base && change(key, kind))))));
}

export function revenueBars(fin) {
  const rows = fin.rows.filter((r) => r.revenue > 0);
  const max = Math.max(...rows.map((r) => r.revenue));
  return h('div', {}, h('h3', { class: 'sub' }, `Revenue by ${fin.period}`),
    h('div', { class: 'bars' }, rows.map((r) => h('div', { title: `Ended ${longDate(r.end)}` },
      money(r.revenue, fin.currency), h('i', { style: `height:${(r.revenue / max * 70).toFixed(1)}%` }),
      fin.period === 'year' ? r.end.slice(0, 4) : monthOf(r.end).replace(' 20', ' ’')))));
}

const VERDICTS = { beat: ['Beat it', 'up'], met: ['Hit it', ''], missed: ['Missed it', 'down'] };

/** What the company forecast, what happened, and why. From data/briefs.js. */
export function guidanceBlock({ next, note, past = [] }, explain) {
  const block = createBlock({ title: 'Did it do what it said it would?' });
  const link = (l) => h('span', { class: 'sub' }, extLink(l.url, { class: 'inline-link' }, l.title));
  block.draw(1, () => [
    next && h('div', { class: 'next' }, h('h3', { class: 'sub' }, `What it expects next: ${next.period}`), h('p', { class: 'prose' }, explain(next.said))),
    note && h('p', { class: 'prose', style: 'margin-top:10px' }, explain(note)),
    past.length > 0 && h('div', { class: 'table-wrap', style: 'margin-top:14px' }, h('table', { class: 'data guidance' },
      h('thead', {}, h('tr', {}, ['Period', 'What it forecast', 'What happened', 'Result', 'Why'].map((t) => h('th', {}, t)))),
      h('tbody', {}, past.map((p) => h('tr', {}, h('td', {}, p.period), h('td', {}, p.said), h('td', {}, p.actual),
        h('td', { class: `verdict ${VERDICTS[p.result][1]}` }, VERDICTS[p.result][0]),
        h('td', {}, explain(p.why), p.links?.map(link))))))),
  ]);
  return block.el;
}

export function changesBlock(changes, explain) {
  const block = createBlock({ title: 'What changed since earlier reports' });
  block.draw(1, () => h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, ['', 'Before', 'Now'].map((t) => h('th', {}, t)))),
    h('tbody', {}, changes.map((c) => h('tr', {}, h('td', {}, h('strong', {}, c.topic)), h('td', {}, explain(c.before)), h('td', {}, explain(c.now))))))));
  return block.el;
}

/** One line for the overview: did it hit its last forecast? */
export function forecastCheck(guidance, onMore) {
  const last = guidance?.past?.[0];
  const more = h('button', { class: 'more', type: 'button', onclick: onMore }, 'See the forecasts and what changed');
  if (!last) return guidance && h('p', { style: 'margin-top:10px' }, more);
  const [verdict, tone] = VERDICTS[last.result];
  return h('div', { class: 'check' }, h('div', {}, h('b', {}, 'It said '), last.said), h('div', {}, h('b', {}, 'It did '), last.actual, ' ', h('span', { class: `verdict ${tone}` }, verdict)), more);
}
