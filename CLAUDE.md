# AI Terminal

Chrome extension (Manifest V3) that replaces the New Tab page with an AI industry terminal. The reader knows finance well, has no software background, and wants to learn AI to get a job at a startup. See README.md for use.

## Commands
- `node scripts/check-sources.mjs`: calls every live source. Must pass before calling work done.
- `npm test`: logic tests (no network).
- To see a change: reload the extension in `chrome://extensions`, then open a new tab. **Raise `version` in `manifest.json` whenever it changes**: Chrome keeps the old site permissions until a reload, and `src/ui/update.js` then offers one.
- `node scripts/build-store.mjs`: builds the public version into `dist/store/` and a zip. `node scripts/build-site.mjs` builds its website.

## Two versions
- This folder is the owner's **personal version**. The **store version** is the same code with the files in `store/` laid over it. `EDITION` (`config/edition.js`) says what each can do.
- The store version must never contact Yahoo, or an outlet whose terms do not allow public use, and must never send typed text anywhere, except a web search the reader explicitly picks in the search box (`EDITION.webSearch`), which goes through `chrome.search` to their own default engine. The owner's mandate of 14 December 2026 added it, because Google requires a New Tab page's search to respect the default engine. Read a source's terms before adding it to `store/config/feeds.js`.
- Its charts and quotes are TradingView's widgets in frames (`src/ui/tradingview.js`), which `EDITION.widgets` turns off. Keep their logo and credit. Load the frame address, never their script. `exchange` in `config/companies.js` must be right for each company.
- `store/providers/stocks.js` reads SEC closing prices from the fails-to-deliver files, for the "SEC closes" tab. The watchlist shows no prices.
- Its content policy forbids inline styles, so set styles through `h()` or the CSSOM.
- **A feature that reads, stores or sends something new** changes `DATA_MAP.md`, the privacy policy in `site/pages.mjs`, `src/ui/pages/settings.js` and `CHROME_WEB_STORE_SUBMISSION.md` in the same commit. The owner chose on 14 December 2026 to publish the legal pages without a lawyer's review: never say that one has read them.
- Never write the contact email into a file. `build-site.mjs` reads it from `CONTACT_EMAIL`.
- Keep both versions usable by keyboard and at 200% zoom, and text contrast at 4.5:1 or more.

## Rules
- **No build step and no npm dependencies.** Plain ES modules. Third-party code is copied into `vendor/` with its license. MV3 blocks remote code.
- **No inline scripts or handlers.** The extension's content policy blocks them.
- **Never contact Google**, in the extension, scripts or tests, and never link to news.google.com. Google News searches got the owner's network blocked from Google Search in December 2026. `src/core/http.js` refuses Google addresses and a test checks it. A site that answers 429 is left alone for 30 minutes.
- **Only `providers/` fetches**, through `src/core/http.js`. UI code reads resources from the scheduler.
- **Feed text is untrusted.** Build elements with `h()` from `src/lib/dom.js`; never use `innerHTML`. Pass links through `safeUrl`.
- **No keys in files.** No source needs one.
- **Finance language is professional** (guide, y/y, bps, RPO, capex, FCF): never explain it. **AI and software terms are explained**, through `config/glossary.js` and `data/lessons.json`.
- **Look:** a terminal. Square bordered panels with title bars that fill the window and scroll inside. No rounded cards, pills, gradients, shadows, em dashes or colored left stripes: use the `not-vibecoded` skill for any visual change. The watchlist must show every company without scrolling.
- **Never take focus on load.** The address bar must stay empty with the cursor in it. The personal version has no web search in the page; the store version offers one only as an explicit choice.
- Content and tuning go in `config/`; colors and sizes go in `css/tokens.css`.
- A new host needs an entry in `host_permissions`.

## How data flows
`src/resources.js` defines each resource (`key`, `ttl`, `fetch`). `src/core/scheduler.js` loads all cached entries in one read, draws them, then refetches what has expired. UI code calls `subscribe(key, fn)`.

- Cached data is always shown. TTL only decides when to refetch.
- `fetch(prev)` gets the previous data, so multi-source providers keep old items for a source that failed and list it in `failed`. Throw only when nothing came back; that produces the "stale" badge.
- Refresh runs only in visible tabs. Web Locks stop two tabs fetching the same thing; `storage.onChanged` shares the result.
- Charts, company news, filings and looked-up quotes are defined on demand. They refresh only while a page uses `follow(key, fn)`, and are pruned after 3 days.
- **Live prices:** `providers/stream.js` reads Yahoo's stream and `src/core/live.js` merges it into `quotes` once a second. Handlers of `quotes` therefore run every second: change text in place, and never reorder rows under the pointer.
- **Breaking news:** `fetchWire` polls `FAST_FEEDS` every 45 s. `src/lib/breaking.js` decides what is major, from `MAJOR` in `config/sources.js`. Major items from the last two hours are pinned above Top news. The reader does not want moving headlines.
- `createBlock` makes a panel and `tabbed` puts several in one frame (`src/ui/parts.js`). Page grids are in `css/layout.css`.
- `src/ui/router.js` shows one page at a time and uses `history.pushState`, so Chrome's Back button works. The URL never changes.

## Written content (`data/`)
- A cloud scheduled task rewrites these daily, following `docs/daily-update.md`, and pushes them to the branch `claude/daily-update`. `main` holds the code and an older copy that ships with the extension.
- `providers/written.js` reads that branch, and `src/core/written.js` shows whichever copy has the later `updated`. After editing a file in `data/` by hand, set `updated`.
- `src/lib/content.js` checks every copy before it is used, and `npm test` runs the same checks. A format change must land in `main` before the task writes it.
- They are JSON because extensions may not run code from the internet.
- **Every figure, reason and link must come from a source you read this session.** Leave out what you cannot support. If sources disagree, say so in the text.
- `daily.json` may hold a `lesson` on a current event. It stays until it is replaced, and does not count toward the course.
- A company note may hold `events`: dated news that matters beyond one quarter, such as a CEO change.
- `covers` is the period end and `written` the date. The page flags a note once a later period is reported (`reportedSince`).
- `beat` means above the guided range, `met` inside it, `missed` below it.
- Lessons use facts that will last: no current prices or model names.
- `scripts/download-filings.mjs` saves full filing text to `.filings/`. The user runs it, because it sends their email address to the SEC.

## Decisions worth knowing
- **Article ranking** (`src/lib/rank.js`): company news counts only from outlets in `OUTLET_TRUST`. `BACKUP_OUTLETS` are used when a company has fewer than 8 stories.
- **SEC numbers** (`providers/filings.js`): companies use different tags for one line, so metrics list several. Revenue takes the largest, because power companies tag customer contracts apart from the total. Quarters missing from filings are worked out from year-to-date totals. Foreign filers have yearly data only.
- **Releases** (`providers/release.js`): finds the EX-99 exhibit of each results 8-K and picks out highlights, guidance and a quote by rules. `src/lib/guidance.js` turns the wording into a revenue range and scores it. It skips full-year and single-segment figures. After changing either, compare results with the verdicts in `data/briefs.json`.
- **SEC access:** `data.sec.gov` is open to scripts. `www.sec.gov` refuses scripts that give no contact address, but works from the extension.
- **Outlets the reader can open** (`MY_OUTLETS`: FT, WSJ, Globe and Mail) are blue, lead a story that several outlets carried, and get a small ranking bonus. Do not pin them or hide the others: the reader wants all the top news.
- **News order:** `rankStories` picks the top stories, and `timeline` shows them newest first under day headings. Bold means several outlets carried it or it is major. Never show a list in score order: the times then look random.
- **SEC pacing:** the SEC refuses clients above about 10 requests a second, so `http.js` spaces them with a lock shared by all tabs.
- **Chart:** `src/ui/chart.js` calls `onPastEdge` when the reader zooms or drags past the oldest price, and the company page loads the next longer range.
- **Chrome's footer** on the New Tab page cannot be removed by an extension. The user can right-click it to hide it.
- **% change:** Yahoo's `chartPreviousClose` is the close before the *requested range*. 1D uses the 1D request; other periods use their own `base:*` resource against the live price.
- **Recent listings:** for ranges that begin before a company listed, `chartPreviousClose` is its first trade. These are flagged `partial` / `sinceListing`.
- **Yahoo `spark`** takes at most 20 symbols per request.
- **Market status** uses the NYSE calendar in settings. Yahoo's session times apply only when they are for today.
- **Visits** end after a 30-minute gap. Otherwise each new tab would clear the "new" markers.
- **Labs with a `ticker`** (Anthropic is ANT, xAI is part of SpaceX, SPCX) open the stock page.
- **Source quirks:** VentureBeat's feeds return a bot check, so it is not used. Company news is Yahoo's plus every loaded feed (`providers/press.js`, `news.js`). Use a feed's final address: Chrome can block one that redirects. Anthropic has no feed, so `parseAnthropicPage` reads JSON embedded in its news page. arXiv's RSS is empty on weekends, so the API is used. Hacker News search must be limited to titles.
- `scripts/lib/dom-stub.mjs` stands in for DOMParser in Node. If `rss.js` uses a new DOM method, add it there.
