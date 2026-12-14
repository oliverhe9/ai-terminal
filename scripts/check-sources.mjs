// Calls every data source through the real provider modules and prints PASS or FAIL.
// Usage: node scripts/check-sources.mjs
import './lib/dom-stub.mjs';
import { readFileSync } from 'node:fs';
import { COMPANIES, INDICES, LABS, SEGMENTS } from '../config/companies.js';
import { FAST_FEEDS, LAB_FEEDS, NEWS_FEEDS } from '../config/sources.js';
import { timeAgo, formatPct, pctChange } from '../src/lib/format.js';
import { CHART_RANGES, fetchBaselines, fetchChart, fetchQuotes, fetchSession } from '../providers/stocks.js';
import { readFeed } from '../providers/feeds.js';
import { fetchCompanyNews } from '../providers/news.js';
import { fetchFilings, fetchFilingWatch } from '../providers/filings.js';
import { searchStocks } from '../providers/search.js';
import { fetchLabNews } from '../providers/labs.js';
import { PAPER_SOURCES } from '../providers/papers.js';
import { fetchDiscussions } from '../providers/community.js';

// TechCrunch refuses Node's default client name, so give a plain one. Chrome sends its own.
const nodeFetch = globalThis.fetch;
globalThis.fetch = (url, init) => nodeFetch(url, { ...init, headers: { 'User-Agent': 'ai-terminal-check/1.0' } });

const DAY = 86_400_000;
const symbols = [...COMPANIES, ...INDICES].map((c) => c.ticker);
let failures = 0;

async function check(name, fn) {
  const t0 = Date.now();
  let line;
  try {
    line = ['PASS', await fn()];
  } catch (err) {
    failures += 1;
    line = ['FAIL', err.message];
  }
  console.log(`${line[0]}  ${name.padEnd(24)} ${String(Date.now() - t0).padStart(5)}ms  ${line[1]}`);
}

const must = (ok, message) => { if (!ok) throw new Error(message); };
const headline = (items, maxAgeDays) => {
  must(items.length, 'no items');
  const newest = items.reduce((a, b) => (b.ts > a.ts ? b : a));
  must(Date.now() - newest.ts < maxAgeDays * DAY, `newest item is ${timeAgo(newest.ts)} old`);
  return `${items.length} items, newest ${timeAgo(newest.ts)}: ${newest.title.slice(0, 80)}`;
};
const complete = (data) => {
  const missing = symbols.filter((s) => !data[s]);
  must(!missing.length, `missing ${missing.join(', ')}`);
};

console.log('\nConfig');
await check('Companies', () => {
  const ids = new Set(SEGMENTS.map((s) => s.id));
  const tickers = COMPANIES.map((c) => c.ticker);
  must(new Set(tickers).size === tickers.length, 'duplicate ticker');
  for (const c of COMPANIES) must(ids.has(c.segment), `${c.ticker} has unknown segment "${c.segment}"`);
  for (const l of LABS) must(!l.ticker || tickers.includes(l.ticker), `${l.name} points to ${l.ticker}, which is not in COMPANIES`);
  return `${COMPANIES.length} companies in ${SEGMENTS.length} segments`;
});
await check('Manifest permissions', () => {
  const { host_permissions: hosts } = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url)));
  const missing = [...NEWS_FEEDS, ...FAST_FEEDS, ...LAB_FEEDS].filter((f) => f.url && !hosts.includes(`${new URL(f.url).origin}/*`));
  must(!missing.length, `no host permission for ${missing.map((f) => f.name).join(', ')}`);
  return `${hosts.length} hosts`;
});

console.log('\nStocks (Yahoo Finance)');
await check('Quotes', async () => {
  const q = await fetchQuotes(symbols);
  complete(q);
  const old = symbols.filter((s) => Date.now() - q[s].time > 5 * DAY);
  must(!old.length, `no recent trades for ${old.join(', ')}`);
  const [c] = COMPANIES;
  return `${symbols.length} symbols, ${c.ticker} ${q[c.ticker].price} (${formatPct(pctChange(q[c.ticker].price, q[c.ticker].prevClose))})`;
});
for (const period of ['5D', '1M', 'YTD']) {
  await check(`Baselines ${period}`, async () => {
    const b = await fetchBaselines(symbols, period);
    complete(b);
    const partial = symbols.filter((s) => b[s].partial);
    return `${symbols.length} symbols${partial.length ? `, listed during this period: ${partial.join(', ')}` : ''}`;
  });
}
for (const range of Object.keys(CHART_RANGES)) {
  await check(`Chart ${range}`, async () => {
    const c = await fetchChart(COMPANIES[0].ticker, range);
    return `${COMPANIES[0].ticker}, ${c.points.length} points`;
  });
}
await check('Trading hours', async () => `regular session opens ${new Date((await fetchSession()).regular.start).toISOString()}`);

await check('Stock search', async () => {
  const hits = await searchStocks('intel');
  must(hits.some((h) => h.ticker === 'INTC'), 'INTC not found');
  return hits.map((h) => h.ticker).join(', ');
});

console.log('\nSEC filings');
for (const c of COMPANIES) {
  await check(c.ticker, async () => {
    const { financials, filings } = await fetchFilings(c);
    must(filings.length, 'no filings');
    const last = financials?.rows.at(-1);
    return `${filings.length} filings, ${last ? `${financials.period} to ${last.end}, revenue ${(last.revenue / 1e9).toFixed(2)}B ${financials.currency}` : 'no numbers published yet'}`;
  });
}

await check('New filings, whole watchlist', async () => {
  const watch = await fetchFilingWatch(COMPANIES);
  must(!watch.failed.length, `failed: ${watch.failed.join(', ')}`);
  const next = Object.entries(watch.companies).filter(([, c]) => c.next).sort((a, b) => a[1].next.localeCompare(b[1].next))[0];
  return `${Object.values(watch.companies).flatMap((c) => c.filings).length} filings in 45 days, next report about ${next?.[0]} ${next?.[1].next}`;
});

// Feeds are tested without their fallback, so a broken primary source still shows up.
console.log('\nNews feeds');
for (const f of NEWS_FEEDS) await check(f.name, async () => headline(await readFeed({ ...f, fallback: null }), 10));

console.log('\nFast news feeds');
for (const f of FAST_FEEDS) await check(f.id, async () => headline(await readFeed(f), 3));

console.log('\nLab blogs');
for (const f of LAB_FEEDS) {
  await check(f.name, async () => headline(await readFeed({ ...f, fallback: null }), 90));
  if (f.fallback) await check(`${f.name} (fallback)`, async () => headline(await readFeed({ ...f, ...f.fallback, fallback: null }), 90));
}

console.log('\nCompany news (Google News)');
for (const c of COMPANIES) await check(c.ticker, async () => headline(await fetchCompanyNews(c), 30));

console.log('\nLabs (Google News)');
for (const l of LABS) await check(l.name, async () => headline(await fetchLabNews(l), 60));

console.log('\nResearch and community');
for (const [, name, fn] of PAPER_SOURCES) await check(name, async () => headline(await fn(), 10));
await check('Hacker News', async () => {
  const items = await fetchDiscussions();
  must(items.length, 'no stories');
  return `${items.length} stories, top: ${items[0].points} points, ${items[0].title.slice(0, 60)}`;
});

console.log(failures ? `\n${failures} check(s) failed.\n` : '\nAll checks passed.\n');
process.exitCode = failures ? 1 : 0;
