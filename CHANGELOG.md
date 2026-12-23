# Changelog

## Personal version 3.5.0 (23 December 2026)

- News times are when a story first came out. Several outlets move the date in their feed each time they edit a story, so older news could look minutes old. CNBC, BBC and Semafor stories now take the time from the article itself. Where no first time can be confirmed, the day is shown without a time.
- Breaking needs a confirmed time, and counts from the first outlet that had the story.
- The Financial Times feed no longer arrives up to two hours late, and the other feeds are read every 2 minutes instead of 5.
- Scrolling out on a price chart shows the whole of the next range, one step at a time.
- The key left of 1 jumps to the search box.

## Store version 1.0.0 (branch `launch-polish`, 14 December 2026)

First public version. Decisions are in `PROGRESS.md`; the plain-English report is `SUMMARY.md`.

**New**
- Welcome note on first open, which can be shown again from Settings.
- Follow companies: they move to the top of the list and filter the Filings tab.
- Light, dark or system theme.
- Web search from the search box, through the reader's own default engine, only when chosen.
- Each briefing story links the terms and the lesson that explain it.
- Beginners get the foundation lessons first.
- Tabs remember which one was open.
- New icon, promo tile, marquee and screenshots.

**Fixed**
- Damaged settings emptied the company list.
- A failed source left a panel loading forever; the AI labs panel could be blank.
- Old or damaged saved data could blank a whole page.
- Offline, filings took about three minutes to say they could not load.
- Companies that failed while offline stayed missing after reconnecting.
- Following a company did not show in other open tabs.
- Finishing a lesson did not update the list beside it.
- Searching the same term twice did not scroll to it again.
- TradingView's frame loaded in background tabs.
- Escape jumped to Home and lost the reader's place.

**Accessibility**
- Right and wrong answers are said in words, not only colors.
- Windows high-contrast mode shows selected items.
- The company list is one Tab stop, moved through with the arrow keys.
- Focus stays in place when a button removes itself; each page sets the tab title.
- Search results and tab bars fit a 360 px window.
- axe finds nothing on any page in either theme; Lighthouse accessibility and best practices are 100.

**Lighter on sources**
- SEC filings are checked a batch at a time, only for companies not checked recently, and saved as they arrive.
- The store version refreshes news, lab posts, Hacker News, papers and written content less often, because thousands of readers share each source's limits.

**Safety**
- Lesson patterns that could freeze the page are refused.
- Every outside link is checked; oversized responses are refused.

**Tooling**
- `npm run verify`: lint, logic tests, store build, 19 browser tests with every source mocked, Lighthouse.
- `scripts/build-listing.mjs` draws the icons and promo art; `scripts/take-screenshots.mjs` takes the store screenshots.

**From the final QA pass**
- At 200% zoom or in a narrow window, the chosen page comes before the company list.
- Topic filters move to a second line instead of being cut off.
- The Exercises count follows the answers; a long name no longer breaks the masthead.
- Honest messages when sources fail; a company with no SEC prices yet is not shown as an outage.
- A second Escape clears the search box; glossary results come before articles.
