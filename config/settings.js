// Timing, thresholds and calendars. All durations are in milliseconds.
import { EDITION } from './edition.js';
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
    labPosts: 5 * MIN,
    companyNews: 30 * MIN,
    filings: 30 * MIN,        // one company's SEC numbers, filings and releases
    filingWatch: 5 * MIN,     // new filings across the whole watchlist, on trading days
    filingWatchClosed: 30 * MIN,
    community: 10 * MIN,
    papers: 3 * HOUR,
    written: 15 * MIN,        // briefing, company notes and lessons
    longCharts: 1 * HOUR,     // detail charts longer than 1D
    // The public version asks less often: thousands of readers share these sources' limits.
    ...(EDITION.store && {
      filingWatch: 30 * MIN,      // each company, while EDGAR takes filings (6:00 to 22:00 New York, weekdays)
      filingWatchClosed: 6 * HOUR,
      news: 15 * MIN,
      labPosts: 1 * HOUR,       // the labs post a few times a week
      community: 30 * MIN,
      papers: 12 * HOUR,        // arXiv announces new papers once a day
      written: 2 * HOUR,        // rewritten once a day
    }),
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
  siteUrl: 'https://oliverhe.com/ai-terminal/',

  // The typed greeting. Times are minutes after midnight, in New York and Toronto, or where
  // the reader is in the public version, which leaves out the personal ones.
  greetings: [
    { from: 0, text: 'Good evening' }, { from: 5 * 60, text: 'Good morning' }, { from: 12 * 60, text: 'Good afternoon' },
    { from: 16 * 60 + 30, text: 'Good pre-evening', personal: true }, { from: 18 * 60, text: 'Good evening' },
  ],

  // NYSE calendar. Extend it once a year: https://www.nyse.com/markets/hours-calendars
  holidays: [
    '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26',
    '2026-12-25',
    '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18',
    '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
    '2028-01-17', '2028-02-21', '2028-04-14', '2028-05-29', '2028-06-19', '2028-07-04',
    '2028-09-04', '2028-11-23', '2028-12-25',
  ],
  earlyCloses: ['2026-12-24', '2027-11-26', '2028-07-03', '2028-11-24'], // 1:00 pm close
};
