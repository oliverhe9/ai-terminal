# Launch polish: progress

Read `SWARM_AUDIT_PROMPT.md` first. All work is on the branch `launch-polish`.

**Current step:** 2, audits running in parallel while the browser tests are written.
**Restart:** scheduled task `resume-ai-terminal-launch-polish`, 6:45 PM.

## Done
- Read Google's current policies and first-hand rejection stories. Findings: a New Tab-only dashboard is an explicitly allowed single purpose; naming many brands in the listing and repeating a keyword more than 5 times gets extensions rejected (Yellow Argon); so does the word "Free" on images (Red Nickel); every permission must be used (Purple Potassium).
- Store version: welcome note, followed companies, Filings tab on Home, opens on install, toolbar button, local times, dated briefing that never goes blank, finance glossary, search jumps to the glossary term, labs page without empty sections.

## Next
1. `npm run verify`: harness (`tests/e2e/harness.mjs`, `mocks.mjs`) works; tests, axe and Lighthouse still to write.
2. Audits: results go under "Audit results" below. Spawn again any that is missing there.
3. Offline: TradingView's frame shows Chrome's grey dinosaur page; show a message instead.
4. Listing text: rewrite without the brand list; web search through `chrome.search`; light theme; hide and reorder.

## Decisions
- "The product" here is the store version. The personal version keeps the owner's own choices where the two differ.

## Audit results
(none yet)
