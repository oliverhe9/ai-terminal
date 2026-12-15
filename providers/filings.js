// Company financials and filings from the SEC's free EDGAR data.
// data.sec.gov has the numbers; www.sec.gov has the documents.
import { getJSON, pooled } from '../src/core/http.js';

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
  cashFlow: ['NetCashProvidedByUsedInOperatingActivities', 'NetCashProvidedByUsedInOperatingActivitiesContinuingOperations', 'CashFlowsFromUsedInOperatingActivities'],
  capex: ['PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets', 'PaymentsToAcquireOtherPropertyPlantAndEquipment', 'PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities'],
};

// Balance sheet items are a value on a date, not over a period.
const BALANCE = {
  backlog: ['RevenueRemainingPerformanceObligation'],
  deferred: ['ContractWithCustomerLiability', 'ContractWithCustomerLiabilityCurrent', 'DeferredRevenueCurrent'],
  inventory: ['InventoryNet', 'Inventories'],
  cash: ['CashAndCashEquivalentsAtCarryingValue', 'CashAndCashEquivalents'],
  debt: ['LongTermDebtNoncurrent', 'LongTermDebt', 'LongTermDebtAndCapitalLeaseObligations', 'DebtLongtermAndShorttermCombinedAmount', 'DebtInstrumentCarryingAmount'],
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
    return { end, revenue, grossProfit, operatingIncome: v('operatingIncome'), netIncome: v('netIncome'), eps: v('eps'), research: v('research'), cashFlow: v('cashFlow'), capex: v('capex') };
  });
  return { period: quarterly ? 'quarter' : 'year', currency, rows, balance: readBalance(space, currency, ends.at(-1)) };
}

/** Each balance sheet item now, a quarter ago and a year ago, using one tag throughout. */
function readBalance(space, currency, end) {
  const near = (values, daysBack) => values.find((v) => Math.abs(days(v.end, end) - daysBack) <= 12)?.val ?? null;
  return Object.entries(BALANCE).flatMap(([key, tags]) => {
    for (const tag of tags) {
      const values = [...(space[tag]?.units[currency] ?? [])].filter((v) => !v.start).sort((a, b) => (a.filed < b.filed ? 1 : -1));
      const latest = near(values, 0);
      if (latest != null) return [{ key, latest, previous: near(values, 91), yearAgo: near(values, 364) }];
    }
    return [];
  });
}

// What the item numbers on an 8-K mean, in plain words.
const EVENTS = {
  '1.01': 'Signed a major agreement', '1.02': 'Ended a major agreement', '1.05': 'Cybersecurity incident', '2.01': 'Completed a purchase or sale',
  '2.02': 'Quarterly results', '2.03': 'Took on new debt', '2.05': 'Restructuring or layoffs', '2.06': 'Wrote down an asset',
  '3.02': 'Sold shares privately', '4.01': 'Changed auditor', '4.02': 'Past results can no longer be relied on', '5.02': 'Leadership change', '5.03': 'Changed its bylaws',
  '5.07': 'Shareholder vote results', '7.01': 'Investor update', '8.01': 'Other events',
};
const MAJOR_ITEMS = new Set(['1.01', '1.02', '1.05', '2.01', '2.05', '2.06', '4.01', '4.02', '5.02']);
const FORMS = {
  '10-K': 'Annual report', '10-Q': 'Quarterly report', '20-F': 'Annual report', '6-K': 'Company update', 'S-1': 'Plans to sell shares (IPO filing)', '424B4': 'Final IPO details',
};

// In the first days after a calendar quarter companies only pre-announce, as Tesla does with deliveries.
const tooEarly = (filed) => /-(01|04|07|10)-0\d$/.test(filed);

/** Recent filings worth a reader's time, newest first. `major` marks events that can move a stock. */
export function listFilings(cik, recent) {
  return recent.form.flatMap((form, i) => {
    if (form !== '8-K' && !FORMS[form]) return [];
    const items = (recent.items[i] || '').split(',').filter((x) => x && x !== '9.01');
    const what = form === '8-K' ? [...new Set(items.map((x) => EVENTS[x]).filter(Boolean))].join(', ') || 'Company event' : FORMS[form];
    return [{
      form, what, filed: recent.filingDate[i], at: Date.parse(recent.acceptanceDateTime?.[i]) || null, major: items.some((x) => MAJOR_ITEMS.has(x)), period: recent.reportDate[i], id: recent.accessionNumber[i], results: items.includes('2.02') && !tooEarly(recent.filingDate[i]),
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
    getJSON(`https://data.sec.gov/api/xbrl/companyfacts/CIK${pad(id)}.json`, 25_000).catch((err) => (/404/.test(err.message) ? null : Promise.reject(err))),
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

/**
 * When a company will probably report next: its results dates from a year ago, plus a year.
 * Companies keep to nearly the same calendar, so this is usually right to within a week.
 */
export function nextResults(filings, now = Date.now()) {
  const dates = filings.filter((f) => f.results).map((f) => Date.parse(f.filed));
  const reportedNear = (t) => dates.some((d) => Math.abs(d - t) < 30 * DAY);
  const due = dates.map((d) => d + 364 * DAY).filter((t) => t > now - 10 * DAY && !reportedNear(t)).sort((a, b) => a - b)[0];
  return due ? new Date(due).toISOString().slice(0, 10) : null;
}

/** The companies whose filings are older than `maxAge`, oldest first, at most `batch` of them. */
export function staleCompanies(companies, prev, maxAge, batch = companies.length, now = Date.now()) {
  const at = (c) => prev?.companies?.[c.ticker]?.at ?? 0;
  return companies.filter((c) => !(now - at(c) < maxAge)).sort((a, b) => at(a) - at(b)).slice(0, batch);
}

/**
 * New filings across the whole watchlist: { companies: { ticker: { filings, next, at } }, failed }.
 * Asks only for companies checked longer than `maxAge` ago, a batch at a time, and keeps the rest,
 * so a tab that is open for a few seconds still saves what it fetched.
 */
export async function fetchFilingWatch(companies, prev, { maxAge = 0, batch = companies.length } = {}) {
  const wanted = staleCompanies(companies, prev, maxAge, batch);
  const results = await pooled(wanted, 3, async ({ cik }) => {
    const { filings: { recent } } = await getJSON(`https://data.sec.gov/submissions/CIK${pad(cik)}.json`);
    const all = listFilings(cik, recent);
    const since = new Date(Date.now() - 45 * DAY).toISOString().slice(0, 10);
    return { next: nextResults(all), filings: all.filter((f) => f.filed >= since && f.form !== '6-K').slice(0, 8), at: Date.now() };
  });
  const out = { companies: {}, failed: [] };
  for (const { ticker } of companies) if (prev?.companies?.[ticker]) out.companies[ticker] = prev.companies[ticker];
  results.forEach((r, i) => {
    const { ticker } = wanted[i];
    if (r.status === 'fulfilled') out.companies[ticker] = r.value; else out.failed.push(ticker);
  });
  if (wanted.length && out.failed.length === wanted.length && !Object.keys(out.companies).length) throw results[0].reason;
  return out;
}
