# AI Terminal

A Chrome extension that turns the New Tab page into a terminal for the AI industry: prices, movers, SEC filings, guidance against actuals, news, and a daily AI course for someone without a technical background.

Plain HTML, CSS and JavaScript. No build step, no API keys, nothing to install.

## Install

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder.
4. Open a new tab. If Chrome asks whether to keep the new page, choose **Keep it**.

After you edit a file, click the reload icon on the AI Terminal card in `chrome://extensions`, then open a new tab.

**To hide the bar at the bottom** ("AI Terminal", "Customize Chrome"): right-click it and choose **Hide footer on New Tab page**. Chrome draws that bar, so the extension cannot remove it.

## Use

A new tab starts with the cursor in Chrome's own address bar, so you can search the web as usual. The search box on the page only looks inside the terminal: companies, other US stocks, articles and terms.

| Key | Action |
|---|---|
| `/` or `` ` `` (the key left of 1) | Jump to the terminal's search box |
| `↑` `↓` `Enter` | Move through the company list and open one |
| `Esc` | Go back to the home page |

Chrome's Back button, the **Home** button and the AI Terminal name also take you home.

- **Top news** holds the 40 most important stories of the last days, newest first, in New York time. Bold means several outlets carried it or it is a major event. **Breaking** items stay pinned in red above it for two hours. **All news** has everything. An outlet in **blue** (FT, WSJ, Globe and Mail) is one you can open; change the list in `MY_OUTLETS` in `config/sources.js`.
- **Price chart:** scroll out to step up to the next range (5D to 1M to 6M to 1Y to 5Y to MAX), drag to move, right-click and drag to measure the change between two dates. Esc clears the measurement.
- **Learn AI** offers a lesson on a current event and three more a day: one foundation and two a step harder, each with a reading, a worked example and exercises. Your answers stay in this browser.
- **STALE, updated 14m ago** means the last refresh failed, so you are seeing saved data. It retries by itself.
- Words with a dotted underline show a definition when you point at them.

## What updates by itself

| What | How often | Needs |
|---|---|---|
| Prices | Streamed, drawn every second while trading, including before and after hours. Polling is the backup | An open tab |
| CNBC, Bloomberg, WSJ and NYT headlines | 45 seconds | An open tab |
| Other news, from the publishers' own feeds | 5 minutes (one company's news: 30) | An open tab |
| New 10-K, 10-Q and 8-K filings | 5 minutes on trading days, 30 otherwise | An open tab |
| Financials, balance sheet | 30 minutes | An open tab |
| Earnings releases, revenue guidance and beat or miss | Within 30 minutes of filing, read by fixed rules | An open tab |
| Lesson picks and terms in the news | Daily | Nothing |
| Morning briefing, company notes, the current-event lesson, a new course lesson on Sundays | About 7:15 am | Nothing: it runs in the cloud |

Opening a tab refreshes anything that has expired.

The last row is a cloud scheduled task in Claude named **AI Terminal: daily update**. It follows `docs/daily-update.md` and saves the result to this repository's `claude/daily-update` branch. The extension checks that branch every 15 minutes, so your computer can be off when the task runs. It uses your existing Claude plan. Pause it, run it or read its log at [claude.ai/code/routines](https://claude.ai/code/routines).

Every update is checked before it is shown. If one is broken or GitHub is down, the page keeps the last good copy.

Without the task, everything else keeps working. The briefing disappears after 60 hours, and a company page says when its note is older than its results.

To give Claude the full text of filings, run this with your own email address, which the SEC asks automated tools to provide. The files go in `.filings/`, which is not committed.

```
$env:SEC_CONTACT="you@example.com"; node scripts/download-filings.mjs NVDA AMD
```

## Edit the content

| File | What it holds |
|---|---|
| `config/companies.js` | Companies, their groups, the top-bar indices, AI labs |
| `config/sources.js` | News feeds, which outlets are trusted, wording to filter out |
| `config/topics.js` | Topic filters and the keywords behind them |
| `config/glossary.js` | AI terms, why they matter and the lesson for each |
| `config/learn.js` | The Library's reading list |
| `config/settings.js` | Refresh times and market holidays (listed through 2028) |
| `data/briefs.json` | Company notes |
| `data/daily.json` | The morning briefing |
| `data/lessons.json` | The AI lessons and exercises |
| `css/tokens.css` | Every color, font and spacing value |

**Add a company:** add a line to `COMPANIES` with its Yahoo Finance ticker and a segment id, and a note in `data/briefs.json`.

**Edit a file in `data/`?** Set its `updated` to the current time, because the page shows the newest copy.

**Add a feed:** add a line to `NEWS_FEEDS` or `LAB_FEEDS`. If the site is new, also add it to `host_permissions` in `manifest.json`, or Chrome will block it.

**Too much of one kind of article?** Add a word to `CLICKBAIT` in `config/sources.js`, or change an outlet's score in `OUTLET_TRUST`.

## Two versions

This folder is the personal version. `node scripts/build-store.mjs` builds a public one in `dist/store/`, plus a zip for the Chrome Web Store. It leaves out Yahoo and the major newspapers, whose terms do not allow public use, and adds a Settings page. Its charts and quotes are TradingView's widgets, 15 minutes late. The files that differ are in `store/`.

The website with the privacy policy and terms comes from `site/`. Build it with your contact address, which is not kept in the project:

```
$env:CONTACT_EMAIL="you@example.com"; node scripts/build-site.mjs
```

## Check it

With [Node](https://nodejs.org) 20 or newer, `node scripts/check-sources.mjs` calls every source and prints PASS or FAIL, and `npm test` runs the logic tests.

## Where the data comes from

| Data | Source |
|---|---|
| Prices, charts, stock search | Yahoo Finance's unofficial endpoints |
| Results and filings | The SEC's free EDGAR data |
| Headlines | The feeds of about 20 publishers, listed in `config/feeds.js`. Company news also comes from Yahoo Finance. Nothing is requested from Google |
| Lab posts | OpenAI, DeepMind, NVIDIA, Mistral and Meta feeds; Anthropic's news page |
| Papers and discussion | Hugging Face Daily Papers, arXiv, Hacker News |

Requests go straight from your browser to these sites. They carry no cookies, except possibly Yahoo's own on its live price stream. The extension has no server and collects nothing, but text typed in its search box goes to Yahoo. It is for learning, not investment advice.

TSMC and ASML are based outside the US, so the SEC only has yearly numbers for them in a form the app can read, and their releases cannot be scored automatically. Microsoft, Alphabet and a few others give no quarterly revenue guidance in their releases, so those pages use the written notes. Next earnings dates are estimates based on last year.
