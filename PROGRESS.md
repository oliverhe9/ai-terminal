# Launch polish: progress

Read `SWARM_AUDIT_PROMPT.md` first, then `docs/PROJECT_MAP.md`. All work is on the branch `launch-polish`.

**Current step:** 2, the eight stopped audits rerun (9:30 PM). Then step 3, fixing.
**Restart:** none scheduled; the session is running.

## Done
- Google's policies and rejection stories read: a New Tab-only dashboard is an allowed single purpose; naming many brands or repeating a keyword more than 5 times is rejected (Yellow Argon); so is "Free" on images (Red Nickel) and any unused permission (Purple Potassium).
- Store version: welcome note, followed companies, Filings tab on Home, opens on install, toolbar button, local times, dated briefing, finance glossary.
- `npm run verify`: lint, unit tests, store build, browser tests with mocked sources. Lighthouse is installed but not wired in.
- Bugs fixed: damaged saved settings emptied the company list; a panel whose source never answered loaded forever; an empty panel on AI labs with no headlines; a console warning every time GitHub could not be reached.

## Next
1. Run the eight audits that were stopped before reporting (2 bugs, 3 performance, 4 visual, 5 UX, 6 content and code, 7 accessibility, 8 policy, 9 security). Audits 1 and 10 are below.
2. Company rows are 20 px tall at 1440x800; axe wants 24 px (WCAG 2.2, 2.5.8). That conflicts with "every company visible without scrolling". Its test is marked `todo`; remove that once settled.
3. Offline: TradingView's frame shows Chrome's dinosaur page; show a message instead.
4. Web search through `chrome.search`; light theme; hide panels; reorder followed companies; "not advice, prices delayed" notice where prices show.
5. Update DATA_MAP.md, `site/pages.mjs`, `settings.js` and CHROME_WEB_STORE_SUBMISSION.md for followed companies, the toolbar button and opening on install (not done yet).
6. Listing, images, fresh QA, final zip, SUMMARY.md.

## Decisions
- "The product" is the store version. The personal version keeps the owner's own choices where the two differ.
- TradingView stays, as the owner decided.

## Audit results
### 1. Product utility
The one job: in two minutes a day, what happened in AI, why it matters, and the one idea needed to understand it. Closest rivals: RuntimeWire New Tab, daily.dev, TickerTab.
- High: link each briefing item to the glossary term, lesson and companies it mentions (reuse `AI_TERMS` in `desk.js`).
- High: say what the page is at a glance; shorten the welcome note.
- High: `choosePicks` gives beginners hard lessons. Serve level 1 until the foundations are done.
- High: "Add value without code", "Your edge without code" and `move` speak to a job seeker. Hide or relabel them in the store version. The briefing must not use the first person ("I did not read..."): change `docs/daily-update.md`.
- Medium: blank dates should read "n/a"; Tesla leads "Frontier AI"; Papers and Hacker News are on both Home and Library; "Top news" has one press outlet; no shortcuts for people who lose Chrome's tiles.

### 10. Listing
- Title: "AI Terminal: New Tab for the AI Industry". Summary (131 characters): "Follow the AI industry from your New Tab page: a daily briefing, lessons with exercises, and filings from 30 companies. No account."
- Description: 250 to 400 words, at most 3 outside brands, sections: what it does, who it is for, setup, privacy, please note, to undo it.
- Icon: the 128 px file has no padding. Use 96x96 amber at (16,16) with three near-black bars: x 34, 58, 82; width 12; tops 70, 52, 34; bottom 94. 16 px: x 3, 7, 11; width 2; tops 9, 6, 3; bottom 13. 48 px: x 9, 21, 33; width 6; tops 27, 18, 9; bottom 39. Amber #f5a524 on #0e1012, no green.
- Tiles: left part amber with the bars, right part near-black. 440x280: "AI / TERMINAL". 1400x560: "AI TERMINAL" and "The AI industry in every new tab".
- Screenshots are out of date. Retake: Home briefing; a lesson with an exercise answered; a company page; Filings set to Following; Settings.

### 9. Security (0 high)
- Medium: the `news` pattern check in `src/lib/content.js` can be bypassed (`.*.*.*.*.*.*.*.*Z` freezes the tab on a 40-character headline). Fix: `news` becomes a list of plain words, escaped locally. Format change: land in `main` first, then the daily task's instructions.
- Low: `TASKS[t.type]` accepts inherited keys such as `constructor`; use `Object.hasOwn`. Same for tracks and levels.
- Hardening: response size caps in `http.js`; `extLink` should call `safeUrl` itself.
- Fine: no secrets, strict content policy, every link through `safeUrl`, no `innerHTML`, sandboxed frame, `npm audit` clean.

### 8. Policy (store listing and disclosures)
- The `storage` justification wrongly listed name and progress (those are localStorage). Fixed in the submission notes.
- Disclose followed companies, the background worker, the toolbar button and the tab opened on install. Fixed in DATA_MAP, privacy policy and listing.
- Brand list in the listing; fixed. Ship the Lightweight Charts NOTICE file in `vendor/` if the library has one.
- Show disclosure in the interface (welcome note), a "not investment advice" note by prices, and the full list in the delete warning. Document `welcomed` and `no-google` keys.
- No published Featured checklist: editors judge performance, design, usefulness; tiles, marquee and a right category matter.

### 5. UX
- Welcome note: can never come back, and must say how to undo. Proposed: "AI Terminal replaces your New Tab page. Read the day's briefing below, take a short lesson on the right, or pick a company on the left for its results and filings. To get Chrome's own New Tab back, turn this extension off at chrome://extensions."
- Links all open new tabs: open in the same tab by default (setting for new tab).
- Company list is ~35 Tab stops: make it one (roving tabindex).
- At 200% zoom the list sits above the content: put content first.
- "Next results" estimates explained only on hover: "Next results (est.)".
- Escape jumps Home and loses a lesson: let Escape only close things.
- Remember the last tab of each Home frame.
- Web search first when nothing matches; Alt+Enter always searches the web.
- Theme via a classic script in head (no flash); TradingView `colorTheme` must follow.
- Not-advice line in the masthead; shorten `aiNote`.

### 4. Visual
- Rows: make segment heads plain labels, rows grow to 30 px when there is room, rely on WCAG 2.5.8's equivalent-control exception (search) below ~870 px height.
- 15 raw colors bypass tokens; control borders `--line-strong` are 1.98:1 (need 3:1): add `--edge: #62707c`.
- Font and spacing scales proposed; delete the duplicate reduced-motion rule.
- Light palette (measured, all text >= 4.5:1): bg #dcd8cd, panel #f6f4ee, bar #ebe7dd, raised #efebe2, hover #e5e0d4, line #d8d3c6, line-faint #e6e2d8, line-strong #c4beb0, edge #868070, ink #17191b, ink-2 #3e444a, ink-3 #5b6168, mark #d98a00, mark-ink #8a5200, on-mark #17191b, mark-hover #c27a00, link #0a58a8, up #11703a, down #b42a24, up-bg #dcefe2, down-bg #f7dedb, selected #f4e2bb, selection #f0d28f, now #ece8de, bars #6a8296, scroll #b5afa0, tip-bg #26282b, tip-ink #f1ede2, arrive #f3dca6. Dark additions: line-faint #15181b, edge #62707c, mark-ink #f5a524, on-mark #0b0c0d, mark-hover #ffbb4d, selected #2e2410, selection #5a4312, now #14181b, bars #4a6f8a, scroll #39414a, tip-bg #f1ede2, tip-ink #1c1e1a, arrive #4a3a12.

### 3. Performance (load measured, scale estimated)
- Fast: first draw ~106 ms warm, no layout shift, 250 KB stored.
- High: 30 SEC files every 5 minutes and saved only when all finish. Done: per-company age, batches of 10, 3 at a time; public version 30 min in EDGAR hours, 6 h otherwise.
- Done: public refresh rates: news 15 min, lab posts 1 h, Hacker News 30 min, papers 12 h, written content 2 h.
- Later: one scheduled job could publish the watch list for everyone; Hacker News uses 12 queries per refresh; empty refreshes still write.

### 6. Content and code
- Done: labels in the store version ("Say it in a meeting", "Where non-engineers help", "Try this today", "Reading list"), Hyperscaler and two company descriptions.
- To do in `data/` and `docs/daily-update.md`: no first person, no stock calls ("Positive for TSM"), plain "why"; the `your-edge` lesson speaks to the owner.

### 7. Accessibility
- Done: results width at 360 px, right and wrong answers in words, forced-colors states, aria-current on the selected company, Escape closes the glossary tip, focus after removed controls, title follows the page, tabs wrap at 360 px, feedback live region.
- Open: SEC price chart has no text alternative; revenue bars use title; heading order.

## Decisions (continued)
- Web search: store version only, explicit choice in the search box, through `chrome.search` (Google's rule for New Tab pages). CLAUDE.md still says "No web search in the page"; the edit to that rule waits for the owner.
- Escape no longer jumps Home (it lost the reader's place); Back still works.
- Segment headings in the store version are labels, so every company is always listed; rows grow to 30 px. Below about 870 px of window height rows are under 24 px; the search box is the equivalent way in (WCAG 2.5.8 exception).
- Beginners get foundation lessons first, in both versions.
- New icon and promo art drawn by `scripts/build-listing.mjs` (also used by the personal version).
