// Company financials and filings from the SEC's free EDGAR data.
// data.sec.gov has the numbers; www.sec.gov has the documents.
import { getJSON } from '../src/core/http.js';

const pad = (cik) => String(cik).padStart(10, '0');
const DAY = 86_400_000;
const days = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// Companies tag the same line differently, so each metric lists its possible tags.
const METRICS = {
  revenue: ['RevenueFromContractWithCustomerExcludingAssessedTax', 'Revenues', 'RevenueFromContractWithCustomerIncludingAssessedTax', 'SalesRevenueNet', 'Revenue'],
  grossProfit: ['GrossProfit'],
  costOfRevenue: ['CostOfRevenue', 'CostOfGoodsAndServicesSold', 'CostOfSales'],
  operatingIncome: ['OperatingIncomeLoss', 'ProfitLossFromOperatingActivities'],
  netIncome: ['NetIncomeLoss', 'ProfitLossAttributableToOwnersOfParent', 'ProfitLoss'],
  eps: ['EarningsPerShareDiluted', 'EarningsPerShareBasicAndDiluted', 'DilutedEarningsLossPerShare'],
  research: ['ResearchAndDevelopmentExpense', 'ResearchAndDevelopmentExpenseExcludingAcquiredInProcessCost'],
  capex: ['PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets', 'PaymentsToAcquireOtherPropertyPlantAndEquipment', 'PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities'],
};

const isQuarter = (d) => d >= 80 && d <= 100;
const isYear = (d) => d >= 350 && d <= 380;

/**
 * Turns one tag's reported values into { quarters, years }, each a Map of end date -> value.
 * Filings often give only year-to-date totals, so a missing quarter is the difference
 * between two totals that share a start date. `subtract` is off for per-share figures.
 */
export function splitPeriods(entries, subtract = true) {
  const quarters = new Map();
  const years = new Map();
  const runs = new Map(); // start date -> Map(end date -> value)
  for (const e of [...entries].sort((a, b) => (a.filed < b.filed ? -1 : 1))) { // later filings overwrite
    if (!e.start) continue;
    const span = days(e.start, e.end);
    if (isQuarter(span)) quarters.set(e.end, e.val);
    if (isYear(span)) years.set(e.end, e.val);
    if (!runs.has(e.start)) runs.set(e.start, new Map());
    runs.get(e.start).set(e.end, e.val);
  }
  if (subtract) {
    for (const run of runs.values()) {
      const ends = [...run.keys()].sort();
      for (let i = 1; i < ends.length; i++) {
        if (!quarters.has(ends[i]) && isQuarter(days(ends[i - 1], ends[i]))) quarters.set(ends[i], run.get(ends[i]) - run.get(ends[i - 1]));
      }
    }
  }
  return { quarters, years };
}

/** Builds the financial table from the SEC's company facts file. */
export function buildFinancials(facts) {
  const space = facts['us-gaap']?.NetIncomeLoss || facts['us-gaap']?.Revenues ? facts['us-gaap'] : facts['ifrs-full'] ?? facts['us-gaap'];
  if (!space) return null;
  let currency = null;
  const series = {};
  for (const [metric, tags] of Object.entries(METRICS)) {
    const merged = { quarters: new Map(), years: new Map() };
    for (const tag of tags) {
      const units = space[tag]?.units;
      if (!units) continue;
      const unit = Object.keys(units).find((u) => u.startsWith('USD')) ?? Object.keys(units)[0];
      if (metric === 'revenue') currency ??= unit;
      const part = splitPeriods(units[unit], metric !== 'eps');
      for (const kind of ['quarters', 'years']) {
        for (const [end, v] of part[kind]) {
          const known = merged[kind].get(end);
          // Power companies tag customer contracts apart from total revenue. The larger is the total.
          if (known === undefined || (metric === 'revenue' && v > known)) merged[kind].set(end, v);
        }
      }
    }
    series[metric] = merged;
  }
  // Some filers, mostly foreign ones, only tag yearly numbers.
  const newest = (m) => [...m.keys()].sort().at(-1) ?? '';
  const quarterly = newest(series.revenue.quarters) >= newest(series.revenue.years) && series.revenue.quarters.size >= 2;
  const kind = quarterly ? 'quarters' : 'years';
  const ends = [...series.revenue[kind].keys()].sort().slice(quarterly ? -9 : -5);
  if (!ends.length) return null;
  const rows = ends.map((end) => {
    const v = (m) => series[m][kind].get(end) ?? null;
    const revenue = v('revenue');
    const grossProfit = v('grossProfit') ?? (revenue != null && v('costOfRevenue') != null ? revenue - v('costOfRevenue') : null);
    return { end, revenue, grossProfit, operatingIncome: v('operatingIncome'), netIncome: v('netIncome'), eps: v('eps'), research: v('research'), capex: v('capex') };
  });
  return { period: quarterly ? 'quarter' : 'year', currency, rows };
}

// What the item numbers on an 8-K mean, in plain words.
const EVENTS = {
  '1.01': 'Signed a major agreement', '1.02': 'Ended a major agreement', '1.05': 'Cybersecurity incident', '2.01': 'Completed a purchase or sale',
  '2.02': 'Quarterly results', '2.03': 'Took on new debt', '2.05': 'Restructuring or layoffs', '2.06': 'Wrote down an asset',
  '3.02': 'Sold shares privately', '4.01': 'Changed auditor', '4.02': 'Past results can no longer be relied on', '5.02': 'Leadership change', '5.03': 'Changed its bylaws',
  '5.07': 'Shareholder vote results', '7.01': 'Investor update', '8.01': 'Other news',
};
const FORMS = {
  '10-K': 'Annual report', '10-Q': 'Quarterly report', '20-F': 'Annual report', '6-K': 'Company update', 'S-1': 'Plans to sell shares (IPO filing)', '424B4': 'Final IPO details',
};

/** Recent filings worth a reader's time, newest first. */
export function listFilings(cik, recent) {
  return recent.form.flatMap((form, i) => {
    if (form !== '8-K' && !FORMS[form]) return [];
    const items = (recent.items[i] || '').split(',').filter((x) => x && x !== '9.01');
    const what = form === '8-K' ? [...new Set(items.map((x) => EVENTS[x]).filter(Boolean))].join(', ') || 'Company event' : FORMS[form];
    return [{
      form, what, filed: recent.filingDate[i], period: recent.reportDate[i], results: items.includes('2.02'),
      url: `https://www.sec.gov/Archives/edgar/data/${cik}/${recent.accessionNumber[i].replace(/-/g, '')}/${recent.primaryDocument[i]}`,
    }];
  });
}

let tickers = null;
async function cikFor(ticker) {
  tickers ??= getJSON('https://www.sec.gov/files/company_tickers.json').catch((err) => { tickers = null; throw err; });
  const match = Object.values(await tickers).find((x) => x.ticker === ticker.replace('.', '-'));
  return match?.cik_str ?? null;
}

/** { financials, filings, latestReport } for one company. Null parts mean the SEC has nothing. */
export async function fetchFilings({ ticker, cik }) {
  const id = cik ?? await cikFor(ticker);
  if (!id) return { financials: null, filings: [], latestReport: null };
  const [submissions, facts] = await Promise.all([
    getJSON(`https://data.sec.gov/submissions/CIK${pad(id)}.json`),
    // A newly listed company may not have tagged numbers yet.
    getJSON(`https://data.sec.gov/api/xbrl/companyfacts/CIK${pad(id)}.json`, 15_000).catch((err) => (/404/.test(err.message) ? null : Promise.reject(err))),
  ]);
  const filings = listFilings(id, submissions.filings.recent);
  return {
    cik: id,
    financials: facts ? buildFinancials(facts.facts) : null,
    filings: [...filings.filter((f) => f.form !== '8-K' && f.form !== '6-K').slice(0, 8), ...filings.filter((f) => f.form === '8-K' || f.form === '6-K').slice(0, 14)]
      .sort((a, b) => (a.filed < b.filed ? 1 : -1)),
    latestReport: filings.find((f) => /^(10-[KQ]|20-F)$/.test(f.form)) ?? null,
  };
}
