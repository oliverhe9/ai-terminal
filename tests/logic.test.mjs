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
import { buildFinancials, nextResults, splitPeriods } from '../providers/filings.js';
import { explainMove, rankStories } from '../src/lib/rank.js';
import { readFileSync } from 'node:fs';
import { newest, problems } from '../src/lib/content.js';
import { GLOSSARY } from '../config/glossary.js';
import { readRelease } from '../providers/release.js';
import { choosePicks, streak } from '../src/core/progress.js';
import { reportedSince, revenueGuide, score, trackRecord } from '../src/lib/guidance.js';
import { describeMove } from '../src/lib/explain.js';
import { COMPANIES, LABS } from '../config/companies.js';
import { decodeTick } from '../providers/stream.js';
import { applyTicks } from '../src/lib/ticks.js';
import { isMajor, wireItems } from '../src/lib/breaking.js';
import { newYork } from '../src/core/market.js';
import { agree, linkDay, pageTime, settle } from '../src/lib/stamps.js';
import { TOPICS } from '../config/topics.js';
import { SETTINGS } from '../config/settings.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const WRITTEN = { daily: read('daily'), briefs: read('briefs'), lessons: read('lessons') };
const BRIEFS = WRITTEN.briefs.companies;
const { tracks: TRACKS, lessons: LESSONS } = WRITTEN.lessons;
const HOUR = 3_600_000;
const story = (title, source, hoursAgo = 0, url = `https://${source}.com/${hoursAgo}`) => ({ title, source, url, ts: 1e12 - hoursAgo * HOUR });

test('dedupe merges one story from several outlets and prefers the publisher link', () => {
  const out = dedupe([
    story('OpenAI raises $40 billion in new funding round', 'CNBC', 0, 'https://finance.yahoo.com/x'),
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
  assert.equal(formatPct(pctChange(90, undefined)), 'n/a');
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

test('written content is complete', () => {
  for (const [name, data] of Object.entries(WRITTEN)) assert.deepEqual(problems(name, data), [], name);
  const ids = new Set([...COMPANIES.map((c) => c.ticker), ...LABS.map((l) => l.id)]);
  assert.deepEqual(COMPANIES.map((c) => c.ticker).filter((t) => !BRIEFS[t]), []);
  for (const [ticker, b] of Object.entries(BRIEFS)) {
    assert.ok(ids.has(ticker), ticker);
    for (const r of b.related) assert.ok(ids.has(r.id), `${ticker} -> ${r.id}`);
  }
  for (const g of GLOSSARY) if (g.lesson) assert.ok(LESSONS.some((l) => l.id === g.lesson), `${g.term} links to ${g.lesson}`);
});

test('a broken or older update never replaces good content', () => {
  const good = WRITTEN.daily;
  const later = (changes) => ({ ...structuredClone(good), updated: '2099-01-01T07:00:00-05:00', ...changes });
  assert.equal(newest('daily', [good, later()]).updated, later().updated);
  assert.equal(newest('daily', [good, later({ items: [] })]), good);
  assert.equal(newest('daily', [good, later({ items: 'oops' })]), good);
  const unsafe = later();
  unsafe.items[0].links[0].url = 'javascript:alert(1)';
  assert.equal(newest('daily', [good, unsafe]), good);
  assert.equal(newest('daily', [good, null, undefined]), good);
  assert.equal(newest('daily', [null]), null);
  assert.ok(problems('lessons', { ...WRITTEN.lessons, lessons: [{ ...LESSONS[0], news: '(' }] }).length);
});

test('revenue guidance is read from the ways companies word it', () => {
  const read = (lines, last) => revenueGuide([lines].flat(), last)?.map((n) => Math.round(n / 1e6));
  assert.deepEqual(read('Revenue is expected to be $130.0 billion, plus or minus 3%.', 115.8e9), [126100, 133900]);
  assert.deepEqual(read('AMD expects revenue to be approximately $13.0 billion, plus or minus $300 million.', 11e9), [12700, 13300]);
  assert.deepEqual(read('Revenue of $3.9 - $4.0 billion;', 3.6e9), [3900, 4000]);
  assert.deepEqual(read('First quarter revenue guidance of approximately $38.7 billion', 35e9), [38700, 38700]);
  assert.deepEqual(read(['(in billions, except percentages)', 'Revenue', '$ 56.3'], 54.9e9), [56300, 56300]);
  assert.equal(read('Full year revenue of $46.25 billion to $46.4 billion', 11.6e9), undefined, 'a full-year figure is not the next quarter');
  assert.equal(read('Product revenue of $1,719 million to $1,724 million', 1.7e9), undefined, 'one segment is not the total');
  assert.equal(read('Revenue grew 97% to $35.4 billion.', 34e9), undefined, 'results are not guidance');
});

test('guidance is scored against what was then reported', () => {
  assert.deepEqual([score([10, 11], 12), score([10, 11], 10.5), score([10, 11], 9), score([100, 100], 100.5)], ['beat', 'met', 'missed', 'met']);
  const rows = [{ end: '2026-06-30', revenue: 10e9 }, { end: '2026-09-30', revenue: 13e9 }];
  const release = (filed, text) => ({ filed, url: 'https://x.com', title: '', highlights: [], guidance: [text] });
  const [next, last] = trackRecord([release('2026-11-01', 'We expect revenue of $14 billion to $15 billion'), release('2026-08-01', 'We expect revenue of $11 billion to $12 billion')], rows);
  assert.equal(next.result, null);
  assert.equal(last.result, 'beat');
  // Before the SEC publishes its data, the new quarter comes from the release.
  const early = trackRecord([{ ...release('2027-02-01', 'We expect revenue of $16 billion to $17 billion'), highlights: ['Revenue was $14.5 billion, up 45%'] }, release('2026-11-01', 'We expect revenue of $14 billion to $15 billion')], rows);
  assert.equal(early[1].actual, 14.5e9);
  assert.equal(early[1].result, 'met');
});

test('an earnings release is split into highlights, guidance and quote', () => {
  const r = readRelease(['Acme Reports Third Quarter Results', 'SAN JOSE, Calif., Nov 1 - Acme today reported results.', 'Revenue was $3.2 billion, up 20% from a year ago, driven by data center.',
    '“Demand was strong across every product line this quarter and we are investing to meet it,” said Pat Lee, CEO of Acme Corporation.', 'Business Outlook', 'Revenue is expected to be $3.5 billion, plus or minus 2%.', 'Conference Call', 'Dial 555 at 5pm for $0.'].join('\n'));
  assert.match(r.title, /Acme Reports/);
  assert.deepEqual(r.guidance, ['Revenue is expected to be $3.5 billion, plus or minus 2%.']);
  assert.match(r.highlights[0], /3\.2 billion/);
  assert.match(r.quote, /Pat Lee/);
});

test('new results and the next report date are noticed', () => {
  const f = (form, filed, period, results = false) => ({ form, filed, period, results });
  const filings = [f('8-K', '2026-11-18', '2026-11-18', true), f('10-Q', '2026-08-27', '2026-07-26'), f('8-K', '2026-02-25', '2026-02-25', true)];
  assert.equal(reportedSince('2026-10-25', filings), null);
  assert.equal(reportedSince('2026-07-26', filings).filed, '2026-11-18');
  assert.equal(nextResults(filings, Date.parse('2026-12-13')), '2027-02-24');
});

test('move summaries separate the sector from the company', () => {
  assert.match(describeMove({ name: 'X', pct: 5, group: 4, groupName: 'Semis', market: 1 }), /Sector move/);
  assert.match(describeMove({ name: 'X', pct: -8, group: 0.5, groupName: 'Semis', market: 1 }), /idiosyncratic/);
});

test('daily picks cover each track, mix levels and skip finished lessons', () => {
  const tracks = Object.keys(TRACKS);
  for (let day = 0; day < 30; day++) {
    const picks = choosePicks(LESSONS, tracks, {}, [], day).map((id) => LESSONS.find((l) => l.id === id));
    assert.deepEqual(picks.map((p) => p.track), tracks);
    assert.ok(picks.every((p) => p.level === 1), 'a beginner gets the foundations first');
  }
  const basics = Object.fromEntries(LESSONS.filter((l) => l.level === 1).map((l) => [l.id, '2026-12-01']));
  assert.ok(choosePicks(LESSONS, tracks, basics, [], 0).every((id) => LESSONS.find((l) => l.id === id).level === 2));
  const [first] = choosePicks(LESSONS, tracks, {}, [], 0);
  assert.ok(!choosePicks(LESSONS, tracks, { [first]: '2026-12-13' }, [], 0).includes(first));
  assert.equal(streak({ a: '2026-12-12', b: '2026-12-11', c: '2026-12-09' }, new Date(2026, 11, 13)), 2);
});

/** Writes a price record the way Yahoo's stream does. */
function record({ symbol, price, time, hours, pct }) {
  const varint = (n) => { const out = []; let v = BigInt(n); do { out.push(Number(v & 127n) | (v > 127n ? 128 : 0)); v >>= 7n; } while (v); return out; };
  const float = (n) => [...new Uint8Array(new Float32Array([n]).buffer)];
  return Buffer.from([10, symbol.length, ...Buffer.from(symbol), 21, ...float(price), 24, ...varint(time * 2), 56, hours, 69, ...float(pct)]).toString('base64');
}

test('streamed prices are decoded, and junk is ignored', () => {
  const tick = decodeTick(record({ symbol: 'NVDA', price: 127.5, time: 1_797_000_000_000, hours: 1, pct: 1.5 }));
  assert.deepEqual(tick, { symbol: 'NVDA', price: 127.5, time: 1_797_000_000_000, hours: 'regular', pct: 1.5 });
  assert.equal(decodeTick(btoa('not a price')), null);
});

test('live prices update quotes, and after-hours prices stay separate', () => {
  const quotes = { NVDA: { price: 100, prevClose: 98, time: 10, spark: [98, 99, 100] } };
  const open = applyTicks(quotes, [{ symbol: 'NVDA', price: 102, time: 20, hours: 'regular', pct: 2 }]);
  assert.equal(open.NVDA.price, 102);
  assert.ok(Math.abs(open.NVDA.prevClose - 100) < 1e-9);
  assert.deepEqual(open.NVDA.spark, [98, 99, 102]);
  const late = applyTicks(open, [{ symbol: 'NVDA', price: 103, time: 30, hours: 'post', pct: 1 }]);
  assert.equal(late.NVDA.price, 102);
  assert.equal(late.NVDA.after.price, 103);
  assert.equal(applyTicks(open, [{ symbol: 'NVDA', price: 1, time: 5, hours: 'regular', pct: 0 }, { symbol: 'ZZZ', price: 1, time: 99, hours: 'regular', pct: 0 }]), open);
});

test('big events are breaking news, ordinary ones are not', () => {
  const story = (title, source = 'CNBC') => ({ title, source, url: `https://x.com/${title.length}`, ts: Date.now() - HOUR });
  assert.ok(isMajor(story('Nvidia reinstates Jensen Huang as CEO after board review')));
  assert.ok(isMajor(story('Anthropic to buy chip startup in $4 billion deal')));
  assert.ok(!isMajor(story('What Nvidia engineers eat for lunch')));
  assert.ok(!isMajor(story('Nvidia reinstates Jensen Huang as CEO after board review', 'Some Blog')));
  assert.ok(!isMajor(story('Local bakery to buy rival')));
  const filing = { form: '8-K', what: 'Leadership change', url: 'https://www.sec.gov/x', at: Date.now() - 60_000, major: true };
  const items = wireItems([story('Nvidia unveils new AI chip'), story('Nvidia unveils new AI chip')], { companies: { NVDA: { filings: [filing] } } });
  assert.deepEqual(items.map((i) => [i.ticker, i.major]), [['NVDA', true], ['NVDA', false]]);
});

test('the greeting follows New York time', () => {
  const at = (time) => SETTINGS.greetings.filter((g) => g.from <= newYork(Date.parse(`2026-12-14T${time}:00-05:00`)).minutes).at(-1).text;
  assert.deepEqual(['00:30', '07:00', '13:00', '16:30', '17:59', '18:00'].map(at),
    ['Good evening', 'Good morning', 'Good afternoon', 'Good pre-evening', 'Good pre-evening', 'Good evening']);
});

test('lessons have their extra depth, and a bad current-event lesson is rejected', () => {
  for (const l of [...LESSONS, WRITTEN.daily.lesson].filter(Boolean)) assert.ok(l.example && l.deeper && l.wrong, l.id);
  const { lesson } = WRITTEN.daily;
  if (!lesson) return;
  for (const broken of [{ links: [] }, { date: 'soon' }, { tasks: [] }, { example: { title: 'x' } }]) assert.ok(problems('daily', { ...WRITTEN.daily, lesson: { ...lesson, ...broken } }).length);
});

test('outlets the reader can open win ties, not bigger news', () => {
  const now = Date.now();
  const item = (title, source, hours) => ({ title, source, url: `https://x.com/${source}/${hours}`, ts: now - hours * HOUR, category: 'news' });
  const merged = dedupe([item('Nvidia partner cuts financing for China chip purchases', 'Bloomberg', 1), item('Key Nvidia China partner cuts financing for chip purchases', 'Financial Times', 2)]);
  assert.deepEqual([merged.length, merged[0].source, merged[0].also[0].source], [1, 'Financial Times', 'Bloomberg']);
  const ranked = rankStories([item('OpenAI signs a data center lease', 'CNBC', 1), item('OpenAI signs a large data center lease in Ohio', 'Financial Times', 2)], { now });
  assert.deepEqual(ranked.map((i) => i.source), ['Financial Times', 'CNBC']);
  const big = { ...item('Nvidia reinstates its CEO', 'Bloomberg', 1), also: [{}, {}] };
  assert.equal(rankStories([item('Ada eyes growth in AI customer service', 'Globe & Mail', 1), big], { now })[0].source, 'Bloomberg');
  assert.equal(rankStories([item('Canada\'s best credit cards', 'Globe & Mail', 1)], { now }).length, 0);
});

test('the filings check asks only for stale companies, oldest first, a batch at a time', async () => {
  const { staleCompanies } = await import('../providers/filings.js');
  const now = 1_800_000_000_000;
  const list = [{ ticker: 'A' }, { ticker: 'B' }, { ticker: 'C' }];
  const prev = { companies: { A: { at: now - 1000 }, B: { at: now - 9000 } } };
  assert.deepEqual(staleCompanies(list, prev, 5000, 10, now).map((c) => c.ticker), ['C', 'B']);
  assert.deepEqual(staleCompanies(list, prev, 5000, 1, now).map((c) => c.ticker), ['C']);
  assert.equal(staleCompanies(list, null, 5000, 10, now).length, 3);
});

test('every lesson pattern in use is accepted, and slow ones are refused', async () => {
  const { safePattern } = await import('../src/lib/content.js');
  for (const l of WRITTEN.lessons.lessons) assert.ok(safePattern(l.news), l.news);
  assert.ok(safePattern(WRITTEN.daily.lesson?.news ?? 'x'));
  for (const bad of ['.*.*.*.*Z', 'a*a*a*b', '(a+)+b', '(?:\\w|.)*$', 'x{1,5000}', 'x{3,}y*z+', 'a'.repeat(300)]) assert.equal(safePattern(bad), false, bad);
});

test('the public version asks only for the sites it uses', async () => {
  const manifest = JSON.parse(readFileSync(new URL('../store/manifest.json', import.meta.url)));
  const allowed = manifest.host_permissions.map((p) => p.replace('/*', ''));
  const policy = manifest.content_security_policy.extension_pages;
  const connect = policy.match(/connect-src 'self' ([^;]+)/)[1].split(' ');
  assert.deepEqual([...connect].sort(), [...allowed].sort());
  assert.doesNotMatch(policy, /unsafe|\*|http:/);
  assert.match(policy, /frame-src https:\/\/www\.tradingview-widget\.com;/); // the only page it may show in a frame
  assert.deepEqual(manifest.permissions, ['storage', 'search']); // search: only when the reader chooses a web search
  const { FAST_FEEDS, LAB_FEEDS, NEWS_FEEDS } = await import('../store/config/feeds.js');
  for (const f of [...FAST_FEEDS, ...LAB_FEEDS, ...NEWS_FEEDS]) assert.ok(allowed.includes(new URL(f.url).origin), f.url);
});

test('the public version is nobody\'s in particular and sends nothing while you type', async () => {
  const { EDITION } = await import('../store/config/edition.js');
  assert.deepEqual(EDITION, { store: true, prices: false, widgets: true, pressSearch: false, webSearch: true, name: '' });
  const { searchStocks } = await import('../store/providers/search.js');
  assert.deepEqual(await searchStocks('anything'), []);
});

test('a lesson pattern that could freeze the page is refused', () => {
  const data = JSON.parse(readFileSync(new URL('../data/lessons.json', import.meta.url)));
  assert.deepEqual(problems('lessons', data), []);
  data.lessons[0].news = '(a+)+$';
  assert.equal(problems('lessons', data).length, 1);
});

test('nothing can contact Google, which would block the reader from Google Search', async () => {
  const { getText } = await import('../src/core/http.js');
  const real = globalThis.fetch;
  let asked = 0;
  globalThis.fetch = async () => { asked += 1; return new Response('ok'); };
  try {
    for (const url of ['https://news.google.com/rss/search?q=ai', 'https://www.google.com/', 'https://google.ca/', 'https://www.google.co.uk/', 'https://fonts.googleapis.com/x']) {
      await assert.rejects(getText(url), /not allowed/);
    }
    assert.equal(asked, 0);
    assert.equal(await getText('https://deepmind.google/blog/rss.xml'), 'ok');
  } finally { globalThis.fetch = real; }
  for (const file of ['../manifest.json', '../store/manifest.json']) {
    const { host_permissions: hosts } = JSON.parse(readFileSync(new URL(file, import.meta.url)));
    assert.ok(hosts.every((x) => !/google\.com/.test(x)));
  }
});

test('a site that asks us to slow down is left alone', async () => {
  const { getText } = await import('../src/core/http.js');
  const real = globalThis.fetch;
  let asked = 0;
  globalThis.fetch = async () => { asked += 1; return new Response('', { status: 429 }); };
  try {
    await assert.rejects(getText('https://busy.example/feed'), /429/);
    await assert.rejects(getText('https://busy.example/feed'), /Waiting/);
    assert.equal(asked, 1);
  } finally { globalThis.fetch = real; }
});

test('SEC closing prices: dates, splits and file names', async () => {
  const { adjustSplits, fileNames, joinCloses, parseCloses, tradingDayBefore, unzipText } = await import('../src/lib/closes.js');
  assert.equal(tradingDayBefore('2026-11-27', ['2026-11-26']), '2026-11-25');
  assert.equal(tradingDayBefore('2026-11-16', []), '2026-11-13');
  const text = 'SETTLEMENT DATE|CUSIP|SYMBOL|QUANTITY (FAILS)|DESCRIPTION|PRICE\n20261103|67066G104|NVDA|10|NVIDIA CORP|180.50\n20261104|67066G104|NVDA|10|NVIDIA CORP|.\n20261104|X|OTHER|1|X|5\nTrailer record count 3';
  assert.deepEqual(parseCloses(text, ['NVDA'], []), { NVDA: [['2026-11-02', 180.5]] });
  assert.deepEqual(joinCloses([['2026-11-02', 1]], [['2026-11-01', 2], ['2026-11-02', 3]]), [['2026-11-01', 2], ['2026-11-02', 3]]);
  assert.deepEqual(adjustSplits([['a', 1000], ['b', 101], ['c', 103]]).map((x) => Math.round(x[1])), [100, 101, 103]);
  assert.deepEqual(adjustSplits([['a', 162], ['b', 125]]), [['a', 162], ['b', 125]]);
  assert.deepEqual(fileNames(Date.UTC(2026, 11, 17), 3), ['202611b', '202611a', '202610b']);
  assert.deepEqual(fileNames(Date.UTC(2026, 11, 16), 2), ['202611a', '202610b']);
  await assert.rejects(unzipText(new Uint8Array(40)), /zip/);
});

test('an edited story keeps the time it first came out', () => {
  const now = Date.parse('2026-12-23T18:00:00Z');
  const at = (t) => Date.parse(`2026-12-23T${t}:00Z`);
  const item = (url, ts) => ({ title: 'x', url, ts });
  const one = (feed, i, memory) => settle(feed, [i], memory, now);

  assert.equal(linkDay('https://a.com/2026/12/22/x.html'), Date.UTC(2026, 11, 22));
  assert.equal(linkDay('https://a.com/world/2026/dec/22/x'), Date.UTC(2026, 11, 22));
  assert.equal(linkDay('https://a.com/article/12/22/2026/x?d=2026/01/01'), Date.UTC(2026, 11, 22));
  assert.equal(linkDay('https://a.com/content/2026-99-22/x'), null);

  // Yesterday's link with today's date: the day is shown, not a time.
  const edited = one({}, item('https://nyt.com/2026/12/22/a.html', at('17:55'))).items[0];
  assert.deepEqual([edited.dateOnly, edited.ts], [true, Date.UTC(2026, 11, 22)]);
  // An evening story in New York is dated the next day in UTC, which is not an edit.
  assert.equal(one({}, item('https://a.com/2026/12/22/b', at('02:05'))).items[0].dateOnly, undefined);
  // A steady outlet is believed, and a later date for the same story is not.
  const first = one({}, item('https://ft.com/c', at('15:00')));
  assert.equal(first.items[0].ts, at('15:00'));
  assert.equal(one({}, item('https://ft.com/c?x=1', at('17:55')), first.memory).items[0].ts, at('15:00'));
  // An outlet that moves its dates needs proof: the story appeared between two looks close together.
  const edits = { edits: true };
  assert.equal(one(edits, item('https://nyt.com/d', at('17:59'))).items[0].dateOnly, true);
  const watched = one(edits, item('https://nyt.com/d', at('17:59')), { at: at('17:58'), seen: {} });
  assert.equal(watched.items[0].ts, at('17:59'));
  assert.equal(one(edits, item('https://nyt.com/d', at('17:59')), { at: at('09:00'), seen: {} }).items[0].dateOnly, true);
  // Or the article page says so.
  assert.equal(one({ edits: true, page: true }, item('https://cnbc.com/e', at('17:59'))).items[0].ask, true);
  assert.equal(pageTime('<script>{"datePublished":"2026-12-23T10:06:04+0000"}</script>'), at('10:06') + 4000);
  assert.equal(pageTime('{"datePublished":"2026-12-23"}'), null);
  // Old pieces run again, and dates in the future, are left out.
  assert.equal(one(edits, item('https://bi.com/old-photos-2025-7', at('17:37'))).items.length, 0);
  assert.equal(one({}, item('https://ft.com/f', at('19:00'))).items.length, 0);
  // Copies of one link agree on the confirmed time.
  const copies = agree([{ url: 'u', ts: Date.UTC(2026, 11, 23), dateOnly: true }, { url: 'u', ts: at('15:00') }]);
  assert.ok(copies.every((i) => i.ts === at('15:00') && !i.dateOnly));
});

test('a new write-up of an older story is not breaking', () => {
  const now = Date.now();
  const report = (source, title, hours) => ({ title, source, url: `https://${source}.com/${hours}`, ts: now - hours * HOUR });
  const [merged] = dedupe([report('WSJ', 'Nvidia to buy chip startup Groq for $20 billion', 0.1), report('CNBC', 'Nvidia to buy chip startup Groq for $20 billion', 20)]);
  const [item] = wireItems([merged], null);
  assert.equal(item.major, true);
  assert.ok(now - item.first > 19 * HOUR);
});
