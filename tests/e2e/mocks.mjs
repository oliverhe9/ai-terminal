// Stand-ins for every site the store version reads, so browser tests are repeatable and nothing
// leaves the computer. respond(url, mode) returns { status, type, body }, 'fail' or 'hang'.
import { readFileSync } from 'node:fs';
import { COMPANIES } from '../../config/companies.js';

const DAY = 86_400_000;
const iso = (t) => new Date(t).toISOString();
const day = (t) => iso(t).slice(0, 10);
const json = (data) => ({ status: 200, type: 'application/json', body: JSON.stringify(data) });

const HEADLINES = {
  'techcrunch.com': ['OpenAI raises its revenue forecast for 2027', 'Nvidia and Anthropic sign a chip supply deal', 'Perplexity adds a research agent', 'Microsoft cuts the price of Copilot for small firms', 'Mistral opens an office in Toronto', 'Micron says memory for AI chips is sold out', 'Data center power demand is rising, regulator says', 'Databricks acquires a model evaluation startup'],
  'openai.com': ['A new model for long tasks', 'How a hospital uses agents for scheduling'],
  'deepmind.google': ['A model that predicts floods earlier'],
  'about.fb.com': ['New AI tools for creators'],
  'engineering.fb.com': ['Training large models across regions'],
  'blogs.nvidia.com': ['Liquid cooling for dense racks', 'Robotics simulation on new GPUs'],
  'mistral.ai': ['An open-weight model for edge devices'],
};
const LONG = 'An unusually long headline about artificial intelligence regulation, export controls, data center financing and the reorganization of several research laboratories that nobody shortened before it was published '.repeat(2).trim();
const HOSTILE = '&lt;img src=x onerror=&quot;window.HACKED=1&quot;&gt; OpenAI &lt;script&gt;window.HACKED=1&lt;/script&gt; ships';

function feed(host, mode) {
  const titles = [...HEADLINES[host], ...(mode === 'odd' ? [LONG, HOSTILE] : [])];
  const items = titles.map((t, i) => `<item><title>${t}</title><link>${mode === 'odd' && i === 0 ? 'javascript:alert(1)' : `https://${host}/post-${i}`}</link><pubDate>${new Date(Date.now() - (i * 7 + 1) * 3_600_000).toUTCString()}</pubDate><description>Summary of the story.</description></item>`);
  return { status: 200, type: 'application/rss+xml', body: `<?xml version="1.0"?><rss version="2.0"><channel><title>${host}</title>${items.join('')}</channel></rss>` };
}

/** One company's list of filings: a quarterly report, results and an event. */
function submissions(cik) {
  const seed = cik % 20;
  const rows = [
    ['8-K', '5.02', 2 + seed], ['8-K', '2.02,9.01', 20 + seed], ['10-Q', '', 21 + seed], ['8-K', '2.02,9.01', 111 + seed], ['10-Q', '', 112 + seed],
    ['8-K', '2.02,9.01', 203 + seed], ['10-K', '', 210 + seed], ['8-K', '2.02,9.01', 300 + seed], ['8-K', '2.02,9.01', 385 + seed],
  ];
  const at = (n) => Date.now() - n * DAY;
  return json({ filings: { recent: {
    form: rows.map((r) => r[0]), items: rows.map((r) => r[1]), filingDate: rows.map((r) => day(at(r[2]))), acceptanceDateTime: rows.map((r) => iso(at(r[2]))),
    reportDate: rows.map((r) => day(at(r[2] + 25))), accessionNumber: rows.map((_, i) => `0000000000-26-00000${i}`), primaryDocument: rows.map(() => 'doc.htm'),
  } } });
}

/** Nine quarters of rising figures. */
function facts() {
  const ends = Array.from({ length: 9 }, (_, i) => Date.now() - (45 + (8 - i) * 91) * DAY);
  const series = (first, step) => ({ units: { USD: ends.map((t, i) => ({ start: day(t - 90 * DAY), end: day(t), val: first + step * i, filed: day(t + 25 * DAY) })) } });
  return json({ facts: { 'us-gaap': {
    Revenues: series(20e9, 2e9), GrossProfit: series(12e9, 1.3e9), OperatingIncomeLoss: series(8e9, 1e9), NetIncomeLoss: series(7e9, 0.8e9),
    ResearchAndDevelopmentExpense: series(3e9, 0.2e9), NetCashProvidedByUsedInOperatingActivities: series(9e9, 1e9), PaymentsToAcquirePropertyPlantAndEquipment: series(1e9, 0.1e9),
  } } });
}

const RELEASE = '<html><body><p>Quarterly revenue was $36.0 billion, up 80% from a year ago.</p><p>Data center revenue was a record.</p><p>Outlook for the next quarter: Revenue is expected to be $38.0 billion, plus or minus 2%.</p></body></html>';
const entry = (i) => `<entry><id>http://arxiv.org/abs/2612.0${i}</id><title>${i ? `Language model agents and reasoning, part ${i}` : 'A$\\tau$A: a benchmark'}</title><summary>We study inference.</summary><published>${iso(Date.now() - DAY - i * 1000)}</published><link href="http://arxiv.org/abs/2612.0${i}" rel="alternate"/></entry>`;
const written = (name) => readFileSync(new URL(`../../data/${name}`, import.meta.url), 'utf8');

/** Modes: ok, fail (no connection), hang, error (HTTP 500), limited (429), empty, garbage, odd. */
export function respond(address, mode = 'ok') {
  const url = new URL(address);
  const { hostname: host, pathname } = url;
  if (mode === 'fail' || mode === 'hang') return mode;
  if (mode === 'error') return { status: 500, type: 'text/plain', body: 'error' };
  if (mode === 'limited') return { status: 429, type: 'text/plain', body: 'slow down' };
  if (mode === 'empty') return { status: 200, type: 'text/plain', body: '' };
  if (mode === 'garbage') return { status: 200, type: 'application/json', body: '{"facts": {"us-gaap": 7}, "hits": null, "filings": {}, "items": "x"}' };
  if (host === 'www.tradingview-widget.com') return { status: 200, type: 'text/html', body: '<!doctype html><html lang="en"><title>Chart</title><body style="color:#ccc">Chart stand-in</body></html>' };
  if (HEADLINES[host]) return feed(host, mode);
  if (host === 'raw.githubusercontent.com') return { status: 200, type: 'application/json', body: written(pathname.split('/').at(-1)) };
  if (host === 'hn.algolia.com') return json({ hits: Array.from({ length: 12 }, (_, i) => ({ objectID: String(i), title: `AI project number ${i}`, url: `https://example.com/${i}`, points: 400 - i * 20, num_comments: 30, created_at_i: Math.floor(Date.now() / 1000) - i * 1000 })) });
  if (host === 'export.arxiv.org') return { status: 200, type: 'application/atom+xml', body: `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">${Array.from({ length: 20 }, (_, i) => entry(i)).join('')}</feed>` };
  if (host === 'data.sec.gov') return pathname.includes('companyfacts') ? facts() : submissions(Number(pathname.match(/CIK(\d+)/)[1]));
  if (host === 'www.sec.gov' && pathname.includes('fails-deliver')) return { status: 404, type: 'text/plain', body: '' };
  if (host === 'www.sec.gov' && pathname.endsWith('company_tickers.json')) return json(Object.fromEntries(COMPANIES.map((c, i) => [i, { cik_str: c.cik, ticker: c.ticker }])));
  if (host === 'www.sec.gov' && pathname.endsWith('-index.htm')) return { status: 200, type: 'text/html', body: `<table><tr><td><a href="${pathname.slice(0, pathname.lastIndexOf('/'))}/ex991.htm">ex991.htm</a></td><td>EX-99.1</td></tr></table>` };
  if (host === 'www.sec.gov') return { status: 200, type: 'text/html', body: RELEASE };
  return null; // not a site the extension may contact
}
