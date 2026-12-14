// Lists watchlist companies that have reported a later period than their note in data/briefs.json covers.
// Uses only data.sec.gov. The daily task runs this first, so quiet days cost almost nothing.
import { COMPANIES } from '../config/companies.js';
import { readFileSync } from 'node:fs';
import { listFilings } from '../providers/filings.js';
import { reportedSince } from '../src/lib/guidance.js';

const BRIEFS = JSON.parse(readFileSync(new URL('../data/briefs.json', import.meta.url))).companies;
const out = { due: [], failed: [] };
for (const { ticker, cik } of COMPANIES) {
  try {
    const res = await fetch(`https://data.sec.gov/submissions/CIK${String(cik).padStart(10, '0')}.json`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const filings = listFilings(cik, (await res.json()).filings.recent);
    const brief = BRIEFS[ticker];
    const found = brief ? reportedSince(brief.covers, filings) : filings.find((f) => f.results);
    if (found) out.due.push({ ticker, form: found.form, filed: found.filed, period: found.period, url: found.url, covers: brief?.covers ?? null });
  } catch (err) {
    out.failed.push(`${ticker}: ${err.message}`);
  }
}
console.log(JSON.stringify(out, null, 2));
