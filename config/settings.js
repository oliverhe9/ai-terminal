// Timing, thresholds and calendars. All durations are in milliseconds.
const MIN = 60_000;
const HOUR = 60 * MIN;

export const SETTINGS = {
  refresh: {
    quotesOpen: 30_000,       // during regular market hours
    quotesClosed: 5 * MIN,    // pre-market, after-hours, nights, weekends
    baselines: 1 * HOUR,      // 5D / 1M / YTD reference prices
    session: 1 * HOUR,        // today's trading hours from Yahoo
    wire: 45_000,             // fast feeds: CNBC, Bloomberg, WSJ, NYT
    news: 5 * MIN,
    companyNews: 30 * MIN,
    filings: 30 * MIN,        // one company's SEC numbers, filings and releases
    filingWatch: 5 * MIN,     // new filings across the whole watchlist, on trading days
    filingWatchClosed: 30 * MIN,
    community: 10 * MIN,
    papers: 3 * HOUR,
    written: 15 * MIN,        // briefing, company notes and lessons
    longCharts: 1 * HOUR,     // detail charts longer than 1D
  },

  // A new "visit" starts after this much time away. Items published since the end of
  // the previous visit are marked as new.
  visitGap: 30 * MIN,

  // Company charts and news are cached on demand and dropped after this long.
  detailCacheMaxAge: 3 * 24 * HOUR,

  fetchTimeout: 8_000,       // one slow source holds its panel back at most this long
  slowFetchTimeout: 15_000,  // for arXiv, which often takes several seconds

  // Where the cloud task saves the written content. Its branch is separate from the code.
  contentUrl: 'https://raw.githubusercontent.com/oliverhe9/ai-terminal/refs/heads/claude/daily-update/data/',

  secSpacing: 130,           // pause between SEC requests, which allows about 10 a second

  // The public version's website: privacy policy, terms and help. Its source is in site/.
  siteUrl: 'https://oliverhe9.github.io/ai-terminal/',

  // The typed greeting. Times are New York and Toronto time, as minutes after midnight.
  greetings: [
    { from: 0, text: 'Good evening' }, { from: 5 * 60, text: 'Good morning' }, { from: 12 * 60, text: 'Good afternoon' },
    { from: 16 * 60 + 30, text: 'Good pre-evening' }, { from: 18 * 60, text: 'Good evening' },
  ],

  // NYSE calendar. Extend it once a year: https://www.nyse.com/markets/hours-calendars
  holidays: [
    '2026-12-25',
    '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18',
    '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
    '2028-01-17', '2028-02-21', '2028-04-14', '2028-05-29', '2028-06-19', '2028-07-04',
    '2028-09-04', '2028-11-23', '2028-12-25',
  ],
  earlyCloses: ['2026-12-24', '2027-11-26', '2028-07-03', '2028-11-24'], // 1:00 pm close
};

// Optional API keys. Nothing reads these in v1. A future options page should save them
// under this storage key, and providers should read them from there. Never put a key
// in a file in this project.
export const API_KEYS_STORAGE_KEY = 'apiKeys'; // { finnhub, fmp, anthropic }
