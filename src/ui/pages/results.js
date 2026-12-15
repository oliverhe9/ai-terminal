// Tables for a company page: financials, guidance against actuals, and balance sheet changes.
import { extLink, h } from '../../lib/dom.js';
import { comparison, growth, longDate, money, monthOf, share, shortDate, symbolOf } from '../../lib/explain.js';
import { direction } from '../../lib/format.js';

// label, kind, value
const METRICS = [
  ['Revenue', 'money', (r) => r.revenue],
  ['Gross margin', 'share', (r) => share(r.grossProfit, r.revenue)],
  ['R&D', 'spending', (r) => r.research],
  ['Operating income', 'money', (r) => r.operatingIncome],
  ['Operating margin', 'share', (r) => share(r.operatingIncome, r.revenue)],
  ['Net income', 'money', (r) => r.netIncome],
  ['Diluted EPS', 'eps', (r) => r.eps],
  ['Operating cash flow', 'money', (r) => r.cashFlow],
  ['Capex', 'spending', (r) => r.capex],
  ['Free cash flow', 'money', (r) => r.cashFlow - r.capex],
];
const quarterName = (iso) => monthOf(iso).replace(' 20', ' ’');
const dash = () => h('td', { class: 'num quiet' }, 'n/a');

/** "+21%", "+140 bps", or "n/m" when the base is not positive. */
function changeCell(now, then, kind) {
  if (!Number.isFinite(now) || !Number.isFinite(then)) return dash();
  const tone = kind === 'spending' ? '' : direction(now - then); // more spending is neither good nor bad
  const sign = now >= then ? '+' : '−';
  if (kind === 'share') return h('td', { class: `num ${tone}` }, `${sign}${Math.round(Math.abs(now - then) * 100)} bps`);
  if (then <= 0 || now < 0) return h('td', { class: 'num quiet', title: 'Not meaningful: the base or the result is negative' }, 'n/m');
  return h('td', { class: `num ${tone}` }, `${sign}${Math.abs(growth(now, then)).toFixed(0)}%`);
}

export function resultsTable(fin) {
  const { latest, previous, yearAgo } = comparison(fin);
  const yearly = fin.period === 'year';
  const columns = [latest, previous, yearAgo].filter(Boolean);
  const show = (v, kind) => {
    if (!Number.isFinite(v)) return 'n/a';
    if (kind === 'share') return `${v.toFixed(1)}%`;
    if (kind === 'eps') return `${v < 0 ? '−' : ''}${symbolOf(fin.currency)}${Math.abs(v).toFixed(2)}`;
    return money(v, fin.currency);
  };
  const comparisons = yearly ? [['y/y', previous]] : [['q/q', previous], ['y/y', yearAgo]];
  return h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', {}, yearly ? 'Fiscal year' : 'Quarter ended'),
      columns.map((r) => h('th', { class: 'num' }, quarterName(r.end))), comparisons.filter(([, r]) => r).map(([label]) => h('th', { class: 'num' }, label)))),
    h('tbody', {}, METRICS.filter(([, , read]) => columns.some((c) => Number.isFinite(read(c)))).map(([label, kind, read]) => h('tr', { class: kind === 'share' ? 'ratio' : '' },
      h('td', {}, label), columns.map((c) => h('td', { class: `num${c === latest ? ' now' : ''}` }, show(read(c), kind))),
      comparisons.filter(([, r]) => r).map(([, r]) => changeCell(read(latest), read(r), kind))))));
}

export function revenueBars(fin) {
  const rows = fin.rows.filter((r) => r.revenue > 0).slice(-9);
  const max = Math.max(...rows.map((r) => r.revenue));
  return h('div', { class: 'bars', role: 'figure', 'aria-label': `Revenue by ${fin.period}, oldest first`, title: `Revenue by ${fin.period}` }, rows.map((r) => h('div', { title: `Revenue, period ended ${longDate(r.end)}` },
    money(r.revenue, fin.currency), h('i', { style: `height:${(r.revenue / max * 60).toFixed(1)}%` }), fin.period === 'year' ? r.end.slice(0, 4) : quarterName(r.end))));
}

const VERDICTS = { beat: ['Beat', 'up'], met: ['In line', ''], missed: ['Miss', 'down'] };
const verdict = (r) => h('td', { class: `verdict ${VERDICTS[r][1]}` }, VERDICTS[r][0]);
const range = ([low, high]) => (low === high ? `~${money(low)}` : `${money(low)} – ${money(high)}`);

/** Revenue guidance against actuals, read from the company's releases. Updates itself. */
export function trackTable(record) {
  return h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Quarter'), h('th', { class: 'num' }, 'Revenue guide'), h('th', { class: 'num' }, 'Actual'), h('th', { class: 'num' }, 'vs. mid'), h('th', {}, 'Result'))),
    h('tbody', {}, record.map((r) => {
      const mid = (r.guide[0] + r.guide[1]) / 2;
      const gap = growth(r.actual ?? NaN, mid);
      return h('tr', {}, h('td', {}, r.end ? quarterName(r.end) : 'Next'),
        h('td', { class: 'num' }, extLink(r.url, { title: `Release filed ${longDate(r.filed)}` }, range(r.guide))),
        h('td', { class: 'num now' }, r.actual ? money(r.actual) : 'pending'),
        h('td', { class: `num ${direction(gap)}` }, Number.isFinite(gap) ? `${gap >= 0 ? '+' : '−'}${Math.abs(gap).toFixed(1)}%` : ''),
        r.result ? verdict(r.result) : h('td', {}, ''));
    })));
}

/** Guidance against actuals from a written brief, for companies whose releases cannot be scored. */
export function writtenTable(past, explain) {
  return h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, ['Period', 'Guide', 'Actual', 'Result'].map((t) => h('th', {}, t)))),
    h('tbody', {}, past.map((p) => h('tr', {}, h('td', { class: 'text' }, p.period), h('td', { class: 'text' }, explain(p.said)), h('td', { class: 'text' }, explain(p.actual)), verdict(p.result)))));
}

export const varianceNotes = (past, explain) => h('ul', { class: 'points' }, past.map((p) => h('li', {}, h('strong', {}, `${p.period}: `), explain(p.why),
  p.links?.map((l) => [' ', extLink(l.url, { class: 'inline-link' }, l.title)]))));

export const changesList = (changes, explain) => h('table', { class: 'data' },
  h('thead', {}, h('tr', {}, ['Item', 'Was', 'Now'].map((t) => h('th', {}, t)))),
  h('tbody', {}, changes.map((c) => h('tr', {}, h('td', { class: 'text' }, h('strong', {}, c.topic)), h('td', { class: 'text' }, explain(c.before)), h('td', { class: 'text' }, explain(c.now))))));

const BALANCE = { backlog: 'RPO / backlog', deferred: 'Deferred revenue', inventory: 'Inventory', cash: 'Cash and equivalents', debt: 'Long-term debt' };

/** Balance sheet lines that tend to lead the income statement, straight from the latest filing. */
export function balanceTable(balance, currency) {
  return h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Balance sheet'), ['Latest', 'Prior', 'q/q', 'y/y'].map((t) => h('th', { class: 'num' }, t)))),
    h('tbody', {}, balance.map(({ key, latest, previous, yearAgo }) => h('tr', {}, h('td', {}, BALANCE[key]),
      h('td', { class: 'num now' }, money(latest, currency)), h('td', { class: 'num' }, money(previous ?? NaN, currency)),
      changeCell(latest, previous ?? NaN, 'spending'), changeCell(latest, yearAgo ?? NaN, 'spending')))));
}

/** The company's own words from its newest release. */
export function releaseView(release) {
  const list = (title, lines) => lines.length > 0 && [h('h3', { class: 'sub' }, title), h('ul', { class: 'points' }, lines.map((l) => h('li', {}, l)))];
  return h('div', { class: 'pad' }, h('p', {}, h('strong', {}, release.title || 'Earnings release'), ' ', h('span', { class: 'quiet' }, `filed ${shortDate(release.filed)} `), extLink(release.url, { class: 'inline-link' }, 'Full release')),
    list('Highlights', release.highlights), list('Outlook', release.guidance.filter((l) => l.length > 25)),
    release.quote && [h('h3', { class: 'sub' }, 'Management'), h('p', { class: 'prose' }, release.quote)]);
}
