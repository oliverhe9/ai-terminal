# Data map

What each version reads, stores and sends. Checked against the code and a recorded run on 14 December 2026.

**Keep this true.** When a feature starts to read, store or send something new, update this file, the privacy policy (`site/pages.mjs`), the Settings page (`src/ui/pages/settings.js`) and `CHROME_WEB_STORE_SUBMISSION.md` together.

## Store version
Built from `store/` by `scripts/build-store.mjs`. Manifest V3, two permissions (`storage`, and `search` for a web search the reader chooses), 12 sites, and TradingView's frames. A background worker opens one tab after install and when the toolbar button is pressed, and does nothing else. No server, accounts, payments, analytics, cookies, AI calls, content scripts or message handlers. One third-party library: TradingView Lightweight Charts 5.4.0.

**Single purpose:** Replaces the New Tab page with a dashboard for following and learning about the AI industry.

### Kept on the device

| Data | Where | How long |
|---|---|---|
| Optional name, followed companies, theme, open tabs, whether the welcome note was closed, and other view choices (`prefs`) | `localStorage` | Until deleted in Settings or the extension is removed |
| Lessons done and exercise answers (`learning`) | `localStorage` | The same |
| Time of the last visit (`visit`) | `localStorage` | The same |
| Sites that asked us to slow down (`pause:*`) | `localStorage` | Ignored after 30 minutes |
| A note that old Google News links were removed once (`no-google`) | `localStorage` | Until deleted in Settings or the extension is removed |
| The format of saved content (`cache-format`) | `chrome.storage.local` | The same; older content is fetched again when it changes |
| Downloaded content (`cache:*`) | `chrome.storage.local` | Until replaced or deleted. Company pages opened: dropped once 3 days old, when a new tab opens |
| Pages visited inside the terminal | Tab history | Until the tab closes |

### Sent off the device
Requests carry no cookies and no identifier. Each site sees the IP address, browser type and file requested.

| Site | What is asked for | Reveals about the user |
|---|---|---|
| `data.sec.gov`, `www.sec.gov` | Filings of the fixed company list, and of a company whose page is opened. Files of closing prices for all stocks | Which company page was opened |
| `raw.githubusercontent.com` | Briefing, notes and lessons, every 15 minutes | Nothing more |
| `techcrunch.com`, `openai.com`, `deepmind.google`, `about.fb.com`, `engineering.fb.com`, `blogs.nvidia.com`, `mistral.ai` | Public feeds | Nothing more |
| `export.arxiv.org`, `hn.algolia.com` | Fixed searches for AI papers and discussions | Nothing more |
| `www.tradingview-widget.com`, in a frame, when a company page or the Prices tab is opened. | Price charts and quotes. `src/ui/tradingview.js` sends the companies shown and the extension's own address (`page-uri`), as TradingView's embed code does. Their page also loads from `widget-sheriff.tradingview-widget.com`. No cookies seen | Which companies are looked at, and what is clicked inside the frame |

Text typed in the search box is matched on the device and never sent while typing. If the reader picks "Search the web", `chrome.search.query` hands it to the browser's default search engine, in the same tab, as the address bar would. The extension keeps no copy.

### Chrome Web Store categories
Personally identifiable information: only the optional name, kept on the device. Authentication, health, financial, communications, location, web history, user activity, website content: none.

## Personal version
Loaded from the project folder and not distributed through the store. Everything above, plus:

| Also | Detail |
|---|---|
| Yahoo (`query1.finance.yahoo.com` and the live stream `streamer.finance.yahoo.com`) | Prices, charts and stock search. **Receives text typed in the search box** 0.25 s after a pause in typing. The stream may carry Yahoo cookies, because it cannot be told not to |
| News searches | Text of a news search also goes to Yahoo. Nothing is sent to Google |
| 23 more sites | Publishers' feeds (`config/feeds.js`), Anthropic and Hugging Face |
| CNBC, BBC and Semafor article pages | Read for the time a story first came out, a few at a time and only for stories shown |
| Stored as well | Tickers looked up, for 3 days |

## Website
Static pages at oliverhe.com/ai-terminal/, inside the owner's website project, hosted by Vercel. No cookies, forms, analytics or embeds. Vercel collects visitors' IP addresses, approximate location and system details. People who write to us send an address and a message to a Gmail inbox.

## Behind the scenes
A Claude scheduled task writes the briefing, notes and lessons each morning and saves them to the branch `claude/daily-update`. It handles no user data.

Secrets: none. gitleaks 8.30.1 found nothing in the files or in any commit.

## Files

### In the extension
| File | What it does |
|---|---|
| `manifest.json`, `newtab.html` | Extension settings; the page |
| `css/tokens.css`, `layout.css`, `components.css` | Colours and sizes; page grid; components |
| `icons/` | Extension icons (drawn for this project) and the tab icon (Chrome's shape; personal version only) |
| `vendor/` | The chart library and its license |
| `config/edition.js`, `companies.js`, `feeds.js`, `sources.js`, `topics.js`, `glossary.js`, `learn.js`, `settings.js` | What this version can do; watchlist and labs; feeds; outlet trust; topic filters; definitions; reading list; timings, website and holidays |
| `data/daily.json`, `briefs.json`, `lessons.json` | Packaged copy of the briefing, company notes and lessons |
| `providers/stocks.js`, `stream.js`, `search.js` | Yahoo prices; live prices; stock search |
| `providers/filings.js`, `release.js` | SEC numbers and filings; earnings releases |
| `providers/news.js`, `press.js`, `feeds.js`, `labs.js` | Company and article news; Yahoo news; feed reading; AI lab posts |
| `providers/papers.js`, `community.js`, `written.js` | Papers; Hacker News; our content from GitHub |
| `src/main.js`, `src/resources.js` | Start-up; list of everything downloaded and how often |
| `src/core/http.js`, `scheduler.js`, `cache.js`, `live.js` | All requests; refreshing; storage; live prices |
| `src/core/market.js`, `prefs.js`, `progress.js`, `visits.js`, `written.js` | Market hours; view choices; lesson progress; last visit; newest content |
| `src/lib/dom.js`, `text.js`, `rss.js`, `content.js` | Safe page building; cleaning text and links; reading feeds; checking content |
| `src/ui/tradingview.js` | TradingView's chart and quote table, in frames |
| `src/lib/closes.js` | Reads closing prices out of SEC files |
| `src/lib/rank.js`, `breaking.js`, `dedupe.js`, `classify.js` | Choosing, flagging, merging and sorting news |
| `src/lib/explain.js`, `guidance.js`, `format.js`, `ticks.js` | Text about numbers; guidance scoring; number formats; live price merging |
| `src/ui/` (`chart`, `desk`, `glossary`, `live`, `masthead`, `parts`, `router`, `search`, `watchlist`) | Parts of the screen |
| `src/ui/pages/` (`today`, `company`, `results`, `learn`, `library`, `labs`, `search`, `settings`) | Pages. `settings` appears only in the store version |

### Not shipped
| File | What it does |
|---|---|
| `scripts/check-sources.mjs`, `check-new-results.mjs`, `lib/dom-stub.mjs` | Test every source; list new results; test helper |
| `scripts/download-filings.mjs` | Saves filings for research. Run by hand; sends the contact email the user sets to the SEC |
| `tests/logic.test.mjs`, `package.json` | 36 logic tests, all passing |
| `store/`, `scripts/build-store.mjs` | What the store version replaces; builds its zip |
| `site/`, `scripts/build-site.mjs` | The website and legal pages; builds them |
| `store-assets/` | Screenshots for the listing |
| `docs/daily-update.md`, `README.md`, `CLAUDE.md`, `DATA_MAP.md` | Instructions and notes |
