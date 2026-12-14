// Downloads recent SEC filings for every watchlist company as plain text into .filings/
// (not committed). Used when writing or refreshing the summaries in data/briefs.js.
//
// The SEC asks automated tools to give a contact address, so set one first:
//   PowerShell:  $env:SEC_CONTACT="you@example.com"; node scripts/download-filings.mjs
// Add tickers to limit the run:  node scripts/download-filings.mjs NVDA AMD
import { mkdirSync, writeFileSync } from 'node:fs';
import { COMPANIES } from '../config/companies.js';

const contact = process.env.SEC_CONTACT;
if (!contact) {
  console.error('Set SEC_CONTACT to an email address first. See the top of this file.');
  process.exit(1);
}

const OUT = new URL('../.filings/', import.meta.url);
const GAP = 250; // ms between requests: 4 a second. The SEC allows 10.
const RELEASES = 5;
const REPORTS = 2;

let next = 0;
async function get(url) {
  const wait = next - Date.now();
  next = Math.max(Date.now(), next) + GAP;
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const res = await fetch(url, { headers: { 'User-Agent': `AI Terminal ${contact}` } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', apos: "'", rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', bull: '•' };
const toText = (html) => html
  .replace(/<(script|style|ix:header)[\s\S]*?<\/\1>/gi, '')
  .replace(/<\/(p|div|tr|li|h\d)>|<br[^>]*>/gi, '\n')
  .replace(/<\/t[dh]>/gi, ' ')
  .replace(/<[^>]+>/g, '')
  .replace(/&#x([\da-f]+);/gi, (_, x) => String.fromCodePoint(parseInt(x, 16)))
  .replace(/&#(\d+);/g, (_, x) => String.fromCodePoint(+x))
  .replace(/&(\w+);/g, (w, e) => NAMED[e] ?? w)
  .replace(/[ \t ​]+/g, ' ')
  .replace(/ *\n\s*/g, '\n')
  .trim();

async function recentFilings(cik) {
  const { filings: { recent: r } } = JSON.parse(await get(`https://data.sec.gov/submissions/CIK${String(cik).padStart(10, '0')}.json`));
  return r.form.map((form, i) => ({
    form, filed: r.filingDate[i], period: r.reportDate[i], items: r.items[i], accession: r.accessionNumber[i],
    folder: `https://www.sec.gov/Archives/edgar/data/${cik}/${r.accessionNumber[i].replace(/-/g, '')}/`, doc: r.primaryDocument[i],
  }));
}

/** The press release and similar attachments (type EX-99.x) in one filing. */
async function exhibits(filing) {
  const index = await get(`${filing.folder}${filing.accession}-index.htm`);
  return [...index.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].flatMap(([, row]) => {
    const href = row.match(/href="([^"]+)"/)?.[1];
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => toText(c[1]));
    return href && /^EX-99/.test(cells[3] ?? '') ? [{ type: cells[3], url: `https://www.sec.gov${href}` }] : [];
  });
}

const tickerList = Object.values(JSON.parse(await get('https://www.sec.gov/files/company_tickers.json')));
const cikOf = new Map(tickerList.map((x) => [x.ticker, x.cik_str]));
const wanted = process.argv.slice(2);

for (const { ticker } of COMPANIES.filter((c) => !wanted.length || wanted.includes(c.ticker))) {
  try {
    const cik = cikOf.get(ticker);
    const all = await recentFilings(cik);
    const dir = new URL(`${ticker}/`, OUT);
    mkdirSync(dir, { recursive: true });
    const index = { ticker, cik, reports: [], releases: [] };

    const reports = all.filter((f) => /^(10-[KQ]|20-F|S-1|424B4)$/.test(f.form)).slice(0, REPORTS);
    for (const [i, f] of reports.entries()) {
      const file = `report-${i + 1}.txt`;
      writeFileSync(new URL(file, dir), toText(await get(f.folder + f.doc)));
      index.reports.push({ file, form: f.form, filed: f.filed, period: f.period, url: f.folder + f.doc });
    }

    // US companies announce results in an 8-K with item 2.02. Foreign ones use 6-K.
    const results = all.filter((f) => f.form === '8-K' && f.items.includes('2.02'));
    for (const f of (results.length ? results : all.filter((x) => x.form === '6-K')).slice(0, RELEASES)) {
      const texts = [];
      for (const e of (await exhibits(f)).slice(0, 3)) texts.push(`### ${e.type} ${e.url}\n${toText(await get(e.url))}`);
      const file = `release-${index.releases.length + 1}.txt`;
      writeFileSync(new URL(file, dir), texts.join('\n\n'));
      index.releases.push({ file, filed: f.filed, url: f.folder + f.doc });
    }
    writeFileSync(new URL('index.json', dir), JSON.stringify(index, null, 1));
    console.log(`${ticker.padEnd(6)} ${index.reports.length} reports, ${index.releases.length} earnings releases`);
  } catch (err) {
    console.log(`${ticker.padEnd(6)} FAILED: ${err.message}`);
  }
}
console.log('\nDone.');
