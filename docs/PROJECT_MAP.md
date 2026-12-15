# Project map

For anyone (or any agent) new to the code. `CLAUDE.md` holds the rules; this is where things are.

## What it is
A Chrome extension (Manifest V3, plain HTML, CSS and ES modules, no build step) that replaces the New Tab page with a terminal-style screen for following the AI industry and learning how it works.

One codebase, two versions:
- **Store version**: what the public gets. The project's files with those in `store/` laid over them, built by `node scripts/build-store.mjs` into `dist/store/` and a zip. **This is the product being launched.**
- **Personal version**: the project folder itself, for the owner only. It has live Yahoo prices and more newspapers. `EDITION` (`config/edition.js`, `store/config/edition.js`) says what each can do. Shared code must keep both working.

## Pages (store version)
| Page | File | Shows |
|---|---|---|
| Frame | `newtab.html`, `src/main.js`, `src/ui/masthead.js`, `search.js`, `watchlist.js` | Greeting, tabs, search, market status; 30 companies by segment with the next results date; followed companies on top |
| Home | `src/ui/pages/today.js`, `src/ui/desk.js` | Tabs: Briefing, Top news, Prices (TradingView), Filings (SEC), Earnings dates. Tabs: AI labs, Papers, Hacker News. Learn AI panel |
| Learn AI | `src/ui/pages/learn.js` | 27 lessons and one on a current event, with exercises; progress is saved |
| AI labs | `src/ui/pages/labs.js` | Labs' own posts; headlines by lab |
| Library | `src/ui/pages/library.js` | Glossary, reading list, Hacker News, papers |
| Company | `src/ui/pages/company.js`, `results.js` | AI-written note, SEC results, balance sheet, guide vs. actual, release, TradingView chart, SEC closes, news, filings, related |
| Settings | `src/ui/pages/settings.js` | Name, companies to follow, delete data, privacy, sources, not advice |

Pages switch through `history.pushState` (`src/ui/router.js`); the URL never changes. `store/src/background.js` opens a tab on install and from the toolbar button.

## Data flow
`src/resources.js` defines every resource (key, ttl, fetch). `src/core/scheduler.js` reads all cached entries from `chrome.storage.local` in one call, draws them, then refetches what has expired. Only visible tabs refresh. Web Locks let one tab fetch; `storage.onChanged` shares it with the others. `providers/` fetch, always through `src/core/http.js` (timeouts, SEC pacing, a 30-minute pause after a 429, refusal of Google addresses). UI code calls `subscribe` or `follow`.

Small choices (name, followed companies, lesson progress, answers) are in `localStorage` (`src/core/prefs.js`, `progress.js`, `following.js`).

## Sources (store version)
| Source | Used for | Refresh | Terms |
|---|---|---|---|
| data.sec.gov, www.sec.gov | Filings, results, releases, old closing prices | 5 to 30 min | Free; at most 10 requests a second per visitor |
| raw.githubusercontent.com | Briefing, notes, lessons: JSON, checked by `src/lib/content.js` | 15 min | Public files of our own repository |
| techcrunch.com | Headlines (RSS) | 5 min | Feed may be shown with attribution and links |
| openai.com, deepmind.google, about.fb.com, engineering.fb.com, blogs.nvidia.com, mistral.ai | Lab posts (RSS) | 5 min | Published feeds |
| hn.algolia.com | Hacker News stories | 10 min | Public search service |
| export.arxiv.org | Papers | 3 h | Open API |
| tradingview-widget.com | Charts and quotes, in frames only | When opened | Free widgets; logo and credit must stay; 15 minutes late |

No keys, accounts, server, analytics or cookies. Never contact Google from code or tests.

## Checks
`npm run verify` runs everything: lint, unit tests, the store build, and browser tests on the built extension in real Chrome with every source mocked (`tests/e2e/`), including axe and Lighthouse. Nothing leaves the computer during the browser tests.
`node scripts/check-sources.mjs` calls the live sources.
