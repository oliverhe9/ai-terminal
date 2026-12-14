# AI Terminal

Chrome extension (Manifest V3) that replaces the New Tab page with an AI industry dashboard. See README.md for use and structure.

## Commands
- `node scripts/check-sources.mjs`: calls every live source. Must pass before calling work done.
- `npm test`: logic tests (no network).
- To see a change: reload the extension in `chrome://extensions`, then open a new tab.

## Rules
- **No build step and no npm dependencies.** Plain ES modules. Third-party code is copied into `vendor/` with its license. MV3 blocks remote code.
- **No inline scripts or handlers.** The extension's content policy blocks them.
- **Only `providers/` fetches**, through `src/core/http.js`. UI code reads resources from the scheduler.
- **Feed text is untrusted.** Build elements with `h()` from `src/lib/dom.js`; never use `innerHTML`. Pass links through `safeUrl`.
- **No keys in files.** `API_KEYS_STORAGE_KEY` in `config/settings.js` reserves the storage slot for a future options page.
- Content and tuning go in `config/`; colors and sizes go in `css/tokens.css`.
- A new host needs an entry in `host_permissions`.

## How data flows
`src/resources.js` defines each resource (`key`, `ttl`, `fetch`). `src/core/scheduler.js` loads all cached entries in one read, draws them, then refetches what has expired. UI code calls `subscribe(key, fn)`.

- Cached data is always shown. TTL only decides when to refetch.
- `fetch(prev)` gets the previous data, so multi-source providers keep old items for a source that failed and list it in `failed`. Throw only when nothing came back; that produces the "stale" badge.
- Refresh runs only in visible tabs. Web Locks stop two tabs fetching the same thing; `storage.onChanged` shares the result.
- Company charts and news are defined on demand, stop refreshing when closed, and are pruned after 3 days.

## Decisions worth knowing
- **`src/focus.js` reloads the page once as `?f=1`.** Chrome otherwise keeps focus in the address bar. Confirmed on Chrome 158 with a control test. It must stay a classic script, first in `<head>`.
- **% change:** Yahoo's `chartPreviousClose` is the close before the *requested range*. 1D uses the 1D request; other periods use their own `base:*` resource against the live price.
- **Recent listings:** for ranges that begin before a company listed, `chartPreviousClose` is its first trade. These are flagged `partial` / `sinceListing`.
- **Yahoo `spark`** takes at most 20 symbols per request.
- **Market status** uses the NYSE calendar in settings. Yahoo's session times apply only when they are for today.
- **Visits** end after a 30-minute gap. Otherwise each new tab would clear the "new" markers.
- **Labs with a `ticker`** (Anthropic is ANT, xAI is part of SpaceX, SPCX) open the stock page.
- **Source quirks:** VentureBeat's feeds return a bot check, so it goes through Google News. Anthropic has no feed, so `parseAnthropicPage` reads JSON embedded in its news page. arXiv's RSS is empty on weekends, so the API is used. Google News needs `when:Nd` and sorting. Hacker News search must be limited to titles.
- `scripts/lib/dom-stub.mjs` stands in for DOMParser in Node. If `rss.js` uses a new DOM method, add it there.
