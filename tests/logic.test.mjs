import '../scripts/lib/dom-stub.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { dedupe } from '../src/lib/dedupe.js';
import { classify, compileTopics } from '../src/lib/classify.js';
import { formatPct, pctChange, timeAgo } from '../src/lib/format.js';
import { marketStatus } from '../src/core/market.js';
import { nextVisit } from '../src/core/visits.js';
import { plainText, safeUrl } from '../src/lib/text.js';
import { parseFeed } from '../src/lib/rss.js';
import { parseAnthropicPage } from '../providers/feeds.js';
import { fetchBaselines, fetchQuotes, thin } from '../providers/stocks.js';
import { buildFinancials, splitPeriods } from '../providers/filings.js';
import { explainMove, rankStories } from '../src/lib/rank.js';
import { BRIEFS } from '../data/briefs.js';
import { COMPANIES, LABS } from '../config/companies.js';
import { TOPICS } from '../config/topics.js';
import { SETTINGS } from '../config/settings.js';

const HOUR = 3_600_000;
const story = (title, source, hoursAgo = 0, url = `https://${source}.com/${hoursAgo}`) => ({ title, source, url, ts: 1e12 - hoursAgo * HOUR });

test('dedupe merges one story from several outlets and prefers the publisher link', () => {
  const out = dedupe([
    story('OpenAI raises $40 billion in new funding round', 'CNBC', 0, 'https://news.google.com/x'),
    story('OpenAI raises $40 billion in a funding round led by SoftBank', 'TechCrunch', 2),
    story('Nvidia unveils a new data center chip', 'Ars', 3),
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].source, 'TechCrunch');
  assert.deepEqual(out[0].also.map((a) => a.source), ['CNBC']);
});

test('dedupe keeps different stories about the same company apart', () => {
  const out = dedupe([story('Anthropic opens an office in Singapore', 'a'), story('Anthropic opens a lawsuit over export rules', 'b', 1)]);
  assert.equal(out.length, 2);
});

test('dedupe does not merge similar headlines published weeks apart', () => {
  const out = dedupe([story('Nvidia reports record quarterly revenue', 'a'), story('Nvidia reports record quarterly revenue', 'b', 24 * 30)]);
  assert.equal(out.length, 2);
});

test('topics match whole words only', () => {
  const t = compileTopics(TOPICS);
  assert.ok(classify('Nvidia raises $2 billion', t).includes('chips'));
  assert.ok(classify('Nvidia raises $2 billion', t).includes('funding'));
  assert.ok(!classify('A lawn care startup', t).includes('policy'));
  assert.ok(classify('New GPT-6 benchmarks', t).includes('models'));
  assert.deepEqual(classify('Nothing relevant here', t, 'models'), ['models']);
});

test('percent change and formatting', () => {
  assert.equal(formatPct(pctChange(127.53, 125.57)), '+1.56%');
  assert.equal(formatPct(pctChange(90, 100)), '−10.00%');
  assert.equal(formatPct(pctChange(90, undefined)), '—');
  assert.equal(timeAgo(0), '');
  assert.equal(timeAgo(1e12 - 3 * HOUR, 1e12), '3h');
});

const at = (iso) => Date.parse(iso);
const session = (open, close) => ({
  pre: { start: at(open) - 5.5 * HOUR, end: at(open) }, regular: { start: at(open), end: at(close) }, post: { start: at(close), end: at(close) + 4 * HOUR },
});

test('market status without Yahoo hours', () => {
  const s = (iso) => marketStatus(at(iso), null, SETTINGS);
  assert.equal(s('2026-12-14T09:29:00-05:00'), 'pre');
  assert.equal(s('2026-12-14T09:30:00-05:00'), 'open');
  assert.equal(s('2026-12-14T16:00:00-05:00'), 'after');
  assert.equal(s('2026-12-14T20:00:00-05:00'), 'closed');
  assert.equal(s('2026-12-13T12:00:00-05:00'), 'closed', 'Sunday');
  assert.equal(s('2026-12-25T12:00:00-05:00'), 'closed', 'Christmas');
  assert.equal(s('2026-12-24T13:30:00-05:00'), 'after', 'early close');
  assert.equal(s('2027-07-06T10:00:00-04:00'), 'open', 'daylight time');
});

test('market status uses Yahoo hours only when they are for today', () => {
  const now = at('2026-12-14T14:00:00-05:00');
  assert.equal(marketStatus(now, session('2026-12-14T09:30:00-05:00', '2026-12-14T13:00:00-05:00'), SETTINGS), 'after');
  assert.equal(marketStatus(now, session('2026-12-11T09:30:00-05:00', '2026-12-11T16:00:00-05:00'), SETTINGS), 'open');
});

test('a visit only ends after the gap', () => {
  const gap = 30 * 60_000;
  assert.deepEqual(nextVisit(null, 1000, gap), { lastActive: 1000, newSince: 1000, first: true });
  assert.equal(nextVisit({ lastActive: 5000, newSince: 100 }, 5000 + gap, gap).newSince, 100);
  assert.equal(nextVisit({ lastActive: 5000, newSince: 100 }, 5001 + gap, gap).newSince, 5000);
});

test('feed text is plain and links are web links', () => {
  assert.equal(plainText('AT&amp;amp;T &lt;b&gt; <i>wins</i>&#8217;s'), 'AT&T <b> wins ’s');
  assert.equal(safeUrl('javascript:alert(1)'), null);
  const [item] = parseFeed('<rss><channel><item><title><![CDATA[A & B]]></title><link>https://x.com/1</link><pubDate>Fri, 11 Dec 2026 19:00:00 GMT</pubDate></item></channel></rss>');
  assert.deepEqual([item.title, item.url], ['A & B', 'https://x.com/1']);
  assert.throws(() => parseFeed('<html><body>Security check</body></html>'));
});

test('Anthropic page records are read and decoded', () => {
  const html = String.raw`x{\"_type\":\"article\",\"title\":\"R&D update\",\"slug\":{\"current\":\"rd\"},\"articleType\":\"news\",\"publishedOn\":\"2026-12-10\"}`;
  assert.deepEqual(parseAnthropicPage(html), [{ title: 'R&D update', url: 'https://www.anthropic.com/news/rd', ts: Date.parse('2026-12-10'), dateOnly: true }]);
  assert.throws(() => parseAnthropicPage('<html></html>'));
});

test('sparklines are thinned but keep both ends', () => {
  const t = thin(Array.from({ length: 238 }, (_, i) => i));
  assert.deepEqual([t.length, t[0], t.at(-1)], [40, 0, 237]);
});

test('stock provider handles empty quotes and mid-period listings', async (t) => {
  const day = 86_400;
  const series = (start, n, base) => ({ timestamp: Array.from({ length: n }, (_, i) => start + i * day), close: Array(n).fill(110), chartPreviousClose: base });
  t.mock.method(globalThis, 'fetch', async () => Response.json({ OLD: series(0, 100, 100), IPO: series(80 * day, 20, 105), GONE: { timestamp: [], close: [] } }));
  const b = await fetchBaselines(['OLD', 'IPO', 'GONE'], 'YTD');
  assert.equal(b.OLD.partial, false);
  assert.equal(b.IPO.partial, true);
  assert.equal(b.GONE, undefined);
  const q = await fetchQuotes(['OLD', 'GONE'], { GONE: { price: 7 } });
  assert.equal(q.GONE.price, 7, 'keeps the previous price');
});

test('a missing quarter is worked out from year-to-date totals', () => {
  const e = (start, end, val) => ({ start, end, val, filed: end });
  const { quarters, years } = splitPeriods([e('2025-01-01', '2025-03-31', 10), e('2025-01-01', '2025-06-30', 25), e('2025-01-01', '2025-09-30', 45), e('2025-01-01', '2025-12-31', 80)]);
  assert.deepEqual([...quarters.values()], [10, 15, 20, 35]);
  assert.equal(years.get('2025-12-31'), 80);
});

test('revenue uses the total, not only customer contracts', () => {
  const tag = (vals) => ({ units: { USD: vals.map(([start, end, val]) => ({ start, end, val, filed: end })) } });
  const q = [['2026-01-01', '2026-03-31'], ['2026-04-01', '2026-06-30']];
  const fin = buildFinancials({ 'us-gaap': {
    NetIncomeLoss: tag(q.map((x) => [...x, 5])),
    RevenueFromContractWithCustomerExcludingAssessedTax: tag(q.map((x) => [...x, 60])),
    Revenues: tag(q.map((x) => [...x, 63])),
  } });
  assert.equal(fin.period, 'quarter');
  assert.equal(fin.rows.at(-1).revenue, 63);
});

test('stock tips are dropped and trusted outlets lead', () => {
  const now = Date.now();
  const at = (title, source) => ({ title, source, ts: now - 3_600_000 });
  const ranked = rankStories([at('3 AI Stocks to Buy Now', 'Reuters'), at('Nvidia signs AI chip deal', 'Some Blog'), at('Nvidia unveils new AI chip', 'Reuters')], { now });
  assert.deepEqual(ranked.map((i) => i.source), ['Reuters', 'Some Blog']);
});

test('a price drop is explained by a fitting, trusted headline', () => {
  const ts = Date.now() - 3_600_000;
  const [best] = explainMove([{ title: 'Dell opens new office', source: 'Reuters', ts }, { title: 'Dell shares slide on financing worries', source: 'Reuters', ts }, { title: 'Dell shares fall', source: 'Unknown Blog', ts }], -8);
  assert.match(best.title, /slide/);
});

test('company summaries are complete and point to real companies', () => {
  const ids = new Set([...COMPANIES.map((c) => c.ticker), ...LABS.map((l) => l.id)]);
  assert.deepEqual(COMPANIES.map((c) => c.ticker).filter((t) => !BRIEFS[t]), []);
  for (const [ticker, b] of Object.entries(BRIEFS)) {
    assert.ok(ids.has(ticker), ticker);
    for (const key of ['quarter', 'covers', 'written', 'source', 'business']) assert.ok(b[key], `${ticker} ${key}`);
    for (const key of ['summary', 'drivers', 'meaning', 'watch', 'related', 'changes']) assert.ok(b[key]?.length, `${ticker} ${key}`);
    assert.ok(b.covers < b.written, ticker);
    for (const r of b.related) assert.ok(ids.has(r.id) && r.id !== ticker, `${ticker} -> ${r.id}`);
    assert.ok(b.guidance.next || b.guidance.note, ticker);
    for (const p of b.guidance.past ?? []) {
      assert.ok(['beat', 'met', 'missed'].includes(p.result) && p.said && p.actual && p.why, `${ticker} ${p.period}`);
      for (const l of p.links ?? []) assert.match(l.url, /^https:/);
    }
  }
});
