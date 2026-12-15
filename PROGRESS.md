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
