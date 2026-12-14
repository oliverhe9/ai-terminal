# Data map and inventory (Phase 0)

State of the code on 14 December 2026, version 3.3.0, branch `launch-audit`. Nothing has been fixed yet.
Update this file and the privacy policy whenever a feature starts to read, store or send something new.

`[CONFIRM: ...]` marks something the code cannot answer.

## 1. Summary

**Single purpose (draft):** Replaces the New Tab page with a dashboard for following and learning about the AI industry.

| Question | Answer |
|---|---|
| Website | None exists |
| Own server, API or database | None. The only thing of ours it reads is three text files on GitHub |
| Accounts, sign-in, payments, emails, uploads, user posts | None |
| Analytics, ads, tracking, cookies we set | None |
| AI provider called by the extension | None. Claude writes the briefing, notes and lessons beforehand; nothing a user types goes to an AI |
| Dependencies from npm or pip | None. One vendored library: TradingView Lightweight Charts 5.4.0, Apache-2.0 |
| Secrets or API keys | None in the code or in any commit (pattern scan of all branches; gitleaks was not run) |
| Background service worker, content scripts, message handlers | None. It cannot see the pages a user visits |
| Likely users | Adults interested in AI, markets or jobs in tech. Nothing is aimed at children. `[CONFIRM: countries]` |

## 2. Manifest

| Field | Value |
|---|---|
| `manifest_version` | 3 |
| `permissions` | `storage` only |
| `chrome_url_overrides` | `newtab.html` |
| `content_scripts`, `web_accessible_resources`, `externally_connectable`, `background`, `key`, `update_url` | Not present |
| `content_security_policy` | Not set, so Chrome's MV3 default applies (`script-src 'self'; object-src 'self'`) |
| `minimum_chrome_version` | 120 |

### Host permissions (26, all specific sites, all used)

| Hosts | Used for |
|---|---|
| `query1.finance.yahoo.com` | Prices, charts, stock search |
| `data.sec.gov`, `www.sec.gov` | Company filings and results |
| `news.google.com` | News searches |
| `techcrunch.com`, `www.theverge.com`, `www.technologyreview.com`, `arstechnica.com`, `www.cnbc.com`, `feeds.bloomberg.com`, `www.bloomberg.com` (redirect target), `feeds.content.dowjones.io` (WSJ), `rss.nytimes.com`, `www.ft.com`, `www.theglobeandmail.com` | News feeds |
| `openai.com`, `www.anthropic.com`, `deepmind.google`, `about.fb.com`, `engineering.fb.com`, `blogs.nvidia.com`, `mistral.ai` | AI lab posts |
| `hn.algolia.com`, `huggingface.co`, `export.arxiv.org` | Discussions and papers |
| `raw.githubusercontent.com` | Our briefing, notes and lessons |

It also opens a live connection to `wss://streamer.finance.yahoo.com`. That needs no permission, so it is not in the manifest and must be mentioned in the privacy policy.

## 3. Data the extension touches

### Kept on the user's device
Everything is deleted when the extension is removed. Nothing here is sent to us.

| Data | Where | How long |
|---|---|---|
| Downloaded prices, news, filings, papers, briefing (`cache:*`) | `chrome.storage.local` | Until replaced |
| Charts, news and filings of companies opened, including tickers looked up | `chrome.storage.local` | Dropped once older than 3 days, when a new tab opens |
| Time of the last visit (`visit`) | `localStorage` | Until removed |
| View choices such as chart range (`prefs`) | `localStorage` | Until removed |
| Lessons done and **the answers typed into exercises** (`learning`) | `localStorage` | Until removed. There is no button to delete them |
| Pages visited inside the terminal, including news searches | Tab history | Until the tab closes |

The name "Oliver" is fixed in `config/settings.js`. No name is collected.

### Sent off the device
Every request necessarily shows the site the user's IP address and browser type. `fetch` requests carry no cookies (`credentials: 'omit'` in `src/core/http.js`).

| What is sent | To | When |
|---|---|---|
| **Text typed in the search box** | Yahoo | 0.25 s after each pause in typing, before Enter is pressed. The page does not say so |
| **News searches** | Google News | When the user picks "Search trusted news" |
| Ticker or name of a company opened | Yahoo, SEC, Google News | On opening its page |
| The fixed watchlist | Yahoo (also the live stream), SEC, Google News | On a schedule while a tab is visible |
| Plain feed requests, nothing about the user | The news, lab, paper and discussion sites above | On a schedule while a tab is visible |
| Request for three public files | GitHub | Every 15 minutes while a tab is visible |

**Unverified:** the live price stream is a WebSocket, which `credentials: 'omit'` does not cover. If the user has Yahoo cookies, Chrome may attach them. The README's "without cookies" may therefore be wrong for that one connection.

### Chrome Web Store data categories

| Category | Handled? |
|---|---|
| Personally identifiable, health, financial/payment, authentication, personal communications | No. Share prices are public market data, not the user's finances |
| Location | Not requested. Sites can infer a rough location from an IP address |
| Web history | No. It cannot see other tabs |
| User activity | Stays on the device (visit time, lesson answers), except **search text sent to Yahoo and Google** |
| Website content | No. It reads its own list of feeds, never the user's pages |

Search text is the only thing that needs a decision. Safest course: say it next to the search box, send it only on request, and describe it in the privacy policy. `[CONFIRM on the dashboard: whether Google counts search text sent to a third party, and not to us, as "collected"]`

## 4. People and services behind it

| Service | Role | Gets user data? |
|---|---|---|
| GitHub | Hosts the public code and the daily content | IP address, from requests |
| Anthropic (Claude) | A scheduled cloud task writes the content each morning | No |
| Sites in section 2 | Sources | IP address; Yahoo and Google also get search text |

## 5. What stands out

Ranked. Nothing below has been changed.

### 🔴 Critical: the right to use the data
A public extension is a different use from a personal one. This is the biggest obstacle to launch, and code cannot fix it.

| Source | What its terms say | Read? |
|---|---|---|
| Yahoo prices | No automated collection without permission, no redistribution or commercial use without written permission. The endpoints used are undocumented | [Terms](https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html), sections 1 to 12 |
| Google News feed | Only for a personal feed reader; "any other use" is prohibited | [Feed notice](https://news.google.com/rss) |
| TechCrunch | Allowed with attribution, a link to the article, no changes and no ads | [RSS terms](https://techcrunch.com/rss-terms-of-use/) |
| arXiv | Metadata is free to use. At most one request every 3 seconds; no implied endorsement | [API terms](https://info.arxiv.org/help/api/tou.html) |
| SEC | Free to use, at most 10 requests a second, and automated tools should identify themselves | [Access rules](https://www.sec.gov/os/accessing-edgar-data) |
| FT, WSJ, Bloomberg, NYT, CNBC headlines, The Globe, The Verge | **Not checked**: the pages refused automated reading, were missing, or did not cover feeds. Assume personal use only until read | No |

### 🟠 High
1. **The tab uses Chrome's own icon** (`icons/tab.svg`) and the title "New Tab". Fine privately; in the store it risks breaking Google's branding and impersonation rules.
2. **No privacy policy**, and the page does not say that search text goes to Yahoo as it is typed.
3. **AI-written content is not labelled.** 30 company notes, the briefing and the lessons are written by Claude, about listed companies, with no "AI-written" or "not investment advice" notice on the page. The notice is only in the README.
4. **One account controls what every user reads.** Anyone who gets into the GitHub account can change the briefing and its links for all users within 15 minutes. They cannot run code. Neither branch is protected. `[CONFIRM: is 2-step verification on for GitHub and the Google account?]`
5. **"Oliver" is built in**, so every user is greeted by that name.

### 🟡 Medium
1. The notes and lessons contain about 100 quoted passages from releases and press. Short quotes with a source are usually low risk; they need a check.
2. `CLAUDE.md`, in the public repository, describes the owner's background and job search.
3. Lesson and briefing files include search patterns that run as regular expressions. A badly written one could freeze the page.
4. Colour contrast, text size (10.5 to 13 px), tab keyboard behaviour and screen reader support have not been tested.
5. No content security policy is written down. Chrome's default is already strict on scripts; an explicit one could also limit connections.

### 🟢 Low
1. The repository has no license, so others have no stated right to reuse the code.
2. Links may use `http://`, because some discussion links do. All data requests use HTTPS.
3. Tests, scripts and `docs/` must be left out of the store zip.

### Already in good shape
Manifest V3 with one permission; no remote code, `eval` or `innerHTML`; feed text is inserted as plain text and links are limited to web addresses; downloaded content is checked before use; no secrets, trackers or dependencies; the chart library keeps its license and TradingView attribution; email addresses in the history are GitHub's private address, Anthropic's and an example.

## 6. Files

### Shipped in the extension
| File | What it does |
|---|---|
| `manifest.json`, `newtab.html` | Extension settings; the page |
| `css/tokens.css`, `layout.css`, `components.css` | Colours and sizes; page grid; components |
| `icons/` | Extension icons (drawn for this project) and the tab icon (Chrome's shape) |
| `vendor/` | The chart library and its license |
| `config/companies.js`, `sources.js`, `topics.js`, `glossary.js`, `learn.js`, `settings.js` | Watchlist and labs; feeds and outlet trust; topic filters; definitions; reading list; timings, name and holidays |
| `data/daily.json`, `briefs.json`, `lessons.json` | Packaged copy of the briefing, company notes and lessons |
| `providers/stocks.js`, `stream.js`, `search.js` | Yahoo prices; live prices; stock search |
| `providers/filings.js`, `release.js` | SEC numbers and filings; earnings releases |
| `providers/news.js`, `google-news.js`, `feeds.js`, `labs.js` | News searches; Google News; feed reading; AI lab posts |
| `providers/papers.js`, `community.js`, `written.js` | Papers; Hacker News; our content from GitHub |
| `src/main.js`, `src/resources.js` | Start-up; list of everything downloaded and how often |
| `src/core/http.js`, `scheduler.js`, `cache.js`, `live.js` | All requests; refreshing; storage; live prices |
| `src/core/market.js`, `prefs.js`, `progress.js`, `visits.js`, `written.js` | Market hours; view choices; lesson progress; last visit; newest content |
| `src/lib/dom.js`, `text.js`, `rss.js`, `content.js` | Safe page building; cleaning text and links; reading feeds; checking content |
| `src/lib/rank.js`, `breaking.js`, `dedupe.js`, `classify.js` | Choosing, flagging, merging and sorting news |
| `src/lib/explain.js`, `guidance.js`, `format.js`, `ticks.js` | Text about numbers; guidance scoring; number formats; live price merging |
| `src/ui/` (`chart`, `desk`, `glossary`, `live`, `masthead`, `parts`, `router`, `search`, `watchlist`) | Parts of the screen |
| `src/ui/pages/` (`today`, `company`, `results`, `learn`, `library`, `labs`, `search`) | Pages |

### Not shipped
| File | What it does |
|---|---|
| `scripts/check-sources.mjs`, `check-new-results.mjs`, `lib/dom-stub.mjs` | Test every source; list new results; test helper |
| `scripts/download-filings.mjs` | Saves filings for research. Run by hand; sends the contact email the user sets to the SEC |
| `tests/logic.test.mjs`, `package.json` | 30 logic tests, all passing |
| `docs/daily-update.md`, `README.md`, `CLAUDE.md`, `DATA_MAP.md` | Instructions and notes |

## 7. Questions before Phase 1

1. `[CONFIRM: goal]` Public launch, or an unlisted link for a portfolio? Both get the same review and need the same data rights.
2. `[CONFIRM: data]` License or replace Yahoo prices and Google News, remove them from the store version, or ask permission first?
3. `[CONFIRM: money]` Free, or paid later? This affects data rights and the EU trader declaration.
4. `[CONFIRM: place]` Ontario or Quebec? This sets governing law and how much of Quebec's Law 25 and French-language rules apply.
5. `[CONFIRM: identity]` Which legal or business name, contact email and mailing address may be public? Do not use a home address.
6. `[CONFIRM: website]` There is no site. May one be made on GitHub Pages for the legal pages, or is there a domain?
7. `[CONFIRM: countries]` All regions, or Canada and the US only at first?
