# AI Terminal

A Chrome extension that replaces the New Tab page with a dense, dark dashboard for the AI industry: 30 stocks, deduplicated news, lab releases, papers, Hacker News threads and a learning list.

Plain HTML, CSS and JavaScript. No build step, no API keys, nothing to install.

## Install

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder.
4. Open a new tab. If Chrome asks whether to keep the new page, choose **Keep it**.

After you edit a file, click the reload icon on the AI Terminal card in `chrome://extensions`, then open a new tab.

## Use

| Key | Action |
|---|---|
| `/` | Jump to the search box (your default search engine) |
| `↑` `↓` | Move through the watchlist |
| `Enter` | Open the selected company |
| `Esc` | Close a company or lab page |

- **Orange bar** beside a row: published since your last visit. A visit ends after 30 minutes away.
- **`stale · updated 14m ago`**: the last refresh failed, so you are seeing saved data. It retries by itself.
- **`1 source down`**: one feed in that panel failed. Hover to see which. Its older items stay.
- **`*` before a % change**: the company listed during that period, so the change is since its first trade.

## Edit the content

Everything you are likely to change is in `config/`.

| File | What it holds |
|---|---|
| `companies.js` | Watchlist, segments, top-bar indices, and the labs in Labs Tracker |
| `sources.js` | News feeds, lab blogs, blocked outlets, Hacker News terms, paper keywords |
| `topics.js` | Filter chips and the keywords behind them |
| `learn.js` | The Catch Up / Learn list |
| `settings.js` | Refresh times, visit gap, clocks, market holidays |

**Add a company:** add a line to `COMPANIES` with its Yahoo Finance ticker and a segment id.

**Add a feed:** add a line to `NEWS_FEEDS` or `LAB_FEEDS`. If the site is new, also add it to `host_permissions` in `manifest.json`, or Chrome will block it.

**Change the look:** every color, size and spacing value is in `css/tokens.css`.

**Once a year:** extend the market holidays in `settings.js`. They currently run through 2028.

## Check the data sources

With [Node](https://nodejs.org) 20 or newer:

```
node scripts/check-sources.mjs
```

This calls every source and prints PASS or FAIL with a sample. Run it after editing companies or feeds. `npm test` runs the logic tests.

## Where the data comes from

| Data | Source |
|---|---|
| Prices and charts | Yahoo Finance's unofficial chart endpoints |
| Company and lab headlines | Google News search |
| Industry news | TechCrunch, The Verge, MIT Technology Review, Ars Technica; VentureBeat through Google News |
| Lab posts | OpenAI, DeepMind, NVIDIA, Mistral and Meta feeds; Anthropic's news page |
| Papers | Hugging Face Daily Papers, arXiv |
| Discussion | Hacker News (Algolia search) |

Requests go straight from your browser to these sites, without cookies. The extension has no server and collects nothing.

## Project structure

```
manifest.json   newtab.html
config/         content and settings
providers/      one module per kind of data; the only code that fetches
src/core/       cache, refresh scheduler, market hours, visits
src/lib/        feed parsing, dedupe, topic rules, formatting
src/ui/         top bar, watchlist, detail pages, panels/
css/            tokens.css (theme), layout.css, components.css
vendor/         TradingView Lightweight Charts 5.4.0 (Apache 2.0)
scripts/        check-sources.mjs
tests/          logic tests
```
