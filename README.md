# AI Terminal

A Chrome extension that turns the New Tab page into a plain-English guide to the AI industry: what moved today and why, the few articles worth reading, and how each company is doing against what it promised.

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
| `/` | Jump to the terminal's search box |
| `↑` `↓` `Enter` | Move through the company list and open one |
| `Esc` | Go back to the home page |

Chrome's Back button, the **Back to home** button and the AI Terminal name also take you home.

**Company pages** have four tabs: an overview, results and guidance, news, and SEC filings. Words with a dotted underline show a definition when you point at them.

- **Out of date, last updated 14m ago**: the last refresh failed, so you are seeing saved data. It retries by itself.
- **`*` before a % change**: the company listed during that period, so the change is since its first trade.

## Company summaries

Prices, headlines and SEC numbers update on their own. The written summaries and the forecast table do not: they live in `data/briefs.js` and were written on 13 December 2026 from earnings releases, SEC data and press reports. When a company reports again, its page says the summary is out of date.

To refresh them, open this folder in Claude Code and ask, for example, "refresh the NVDA and AMD briefs". To give it the full text of the filings first, run this with your own email address, which the SEC asks automated tools to provide:

```
$env:SEC_CONTACT="you@example.com"; node scripts/download-filings.mjs NVDA AMD
```

The files go in `.filings/`, which is not committed.

## Edit the content

| File | What it holds |
|---|---|
| `config/companies.js` | Companies, their groups, the top-bar indices, AI labs |
| `config/sources.js` | News feeds, which outlets are trusted, wording to filter out |
| `config/topics.js` | Topic filters and the keywords behind them |
| `config/glossary.js` | Definitions |
| `config/learn.js` | The Learn page's reading list |
| `config/settings.js` | Refresh times and market holidays (listed through 2028) |
| `data/briefs.js` | Company summaries, forecasts and what changed |
| `css/tokens.css` | Every color, font and spacing value |

**Add a company:** add a line to `COMPANIES` with its Yahoo Finance ticker and a segment id, and a summary in `data/briefs.js`.

**Add a feed:** add a line to `NEWS_FEEDS` or `LAB_FEEDS`. If the site is new, also add it to `host_permissions` in `manifest.json`, or Chrome will block it.

**Too much of one kind of article?** Add a word to `CLICKBAIT` in `config/sources.js`, or change an outlet's score in `OUTLET_TRUST`.

## Check it

With [Node](https://nodejs.org) 20 or newer, `node scripts/check-sources.mjs` calls every source and prints PASS or FAIL, and `npm test` runs the logic tests.

## Where the data comes from

| Data | Source |
|---|---|
| Prices, charts, stock search | Yahoo Finance's unofficial endpoints |
| Results and filings | The SEC's free EDGAR data |
| Headlines | Google News, limited to trusted outlets, plus TechCrunch, The Verge, MIT Technology Review, Ars Technica and VentureBeat |
| Lab posts | OpenAI, DeepMind, NVIDIA, Mistral and Meta feeds; Anthropic's news page |
| Papers and discussion | Hugging Face Daily Papers, arXiv, Hacker News |

Requests go straight from your browser to these sites, without cookies. The extension has no server and collects nothing. It is for learning, not investment advice.

TSMC and ASML are based outside the US, so the SEC only has yearly numbers for them in a form the app can read. Anthropic has none yet.
