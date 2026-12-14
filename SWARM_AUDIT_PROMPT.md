# Autonomous Launch Polish: AI Terminal (Chrome New Tab Extension)

The owner's instructions of 14 December 2026, kept here so that a new session can continue the work.

## Mandate
Lead engineer and orchestrator, with full autonomy for about 3 hours. Do not stop to ask. Make the best decision, fix it, keep going.

Goal: a polished, bug-free, store-ready extension, good enough for the Chrome Web Store **Featured badge**: technical best practices, an enjoyable and intuitive experience, the latest platform APIs, respect for privacy, and a clear listing with quality images and a detailed description. The owner submits and applies for the badge.

The product: a Bloomberg-style dashboard that replaces Chrome's new tab page. It keeps a search bar and shows the top ~30 AI companies grouped by segment with stock charts and news, plus the latest AI news and things to learn.

## Keep working, and survive running out of usage
- Never idle while usage is available. Next highest-impact task right away, until the release bar in Step 4 is met.
- Keep `PROGRESS.md` updated after every fix (current step, done, in progress, next by priority, decisions) and commit it with the work. Commit often. Never leave the code broken between commits.
- A restart is scheduled for 6:45 PM America/Toronto.
- When resuming: read this file and `PROGRESS.md`, run `npm run verify`, carry on from the next item. Re-spawn only audits whose results are not recorded.

## Decisions
- When unsure, do what a senior product engineer at a top company would do, and write one line in the changelog.
- Improve, don't reinvent. Cut or merge only what is broken beyond repair or hurts the experience, and log why.
- Branch `launch-polish`, small logical commits. Never force-push, never touch `main`, never delete files outside the repo.
- **Never:** publish or upload to the Chrome Web Store; sign up for paid services or spend money; rotate, revoke or create API keys or accounts; commit secrets; send emails or messages. Do everything around it and note it in the summary.
- Blocked (for example a source needs a key)? Build a clean fallback and move on.

## Subagents
- Audit in parallel (read-only). Fix in parallel only on completely separate files. Give each only the context it needs.
- Budget: 20 min map and tests, 40 audit, 90 fix, 30 verification and packaging. Highest impact first.

## Step 1: Map and test setup
- `docs/PROJECT_MAP.md`: every feature, data source and its terms, data flow (fetch, cache, render), manifest.
- Test harness: Playwright or Puppeteer with the unpacked extension and a new tab, network mocking (failures, slow, offline), unit tests, lint/type checks, axe-core, Lighthouse. One command: `npm run verify`.

## Step 2: Audit (parallel, read-only; findings with file/line, how to reproduce, fix, severity)
1. **Product utility.** Value obvious within 3 seconds? Compare competing new-tab extensions; name the one job this must do best. Flag filler, stale company list, anything that dilutes the single purpose.
2. **Bug hunter.** First install with empty cache; every API failing, slow, malformed, empty or rate-limiting (no crashes or blank screens; loading, error and empty states everywhere); offline then online; 20 tabs quickly; market closed, weekends, holidays, stale prices; renamed or delisted tickers; long headlines; timezones; narrow to ultrawide and 200% zoom; light/dark; browser restart and extension update; the search bar. Zero console errors or warnings. Every bug gets a failing test first.
3. **Performance.** Cached data at once, refresh in the background, no network before first paint, no layout shift or flashes, small bundle. 10,000 users x 30 tabs a day: how many calls, against which limits, at what cost? Shared caching and de-duplication.
4. **Visual design.** Deliberate, a real terminal: dense but calm, strict grid, tabular numbers, consistent scale, color for meaning. No AI-template tells. Design tokens everywhere. Up/down never by color alone.
5. **UX and onboarding.** Understood in 10 seconds. Light, skippable welcome that also says how to restore Chrome's new tab. Customization (choose/reorder companies, hide modules, theme) easy to find, saved instantly. Hover/focus, click targets, link behaviour, no shortcut conflicts. Remove clicks from the top 3 journeys.
6. **Readability and content.** Plain, specific, consistent, typo-free. Signs on % changes, consistent decimals, 1.2T/450B. "Updated X min ago" and market status. Every news item: source, time, link. Code reads as if a careful human wrote it: clear names, small functions, comments explaining why, no dead code or leftover logs.
7. **Accessibility (WCAG 2.2 AA).** Keyboard, focus ring, skip link, Escape, landmarks, headings, labels, text alternatives for charts, AA contrast in both themes, 200% zoom, reduced motion, title and lang.
8. **Store policy and legal.** Current policies. MV3, no remote code or eval, minimum permissions, correct override. The search bar must use `chrome.search`, so searches go to the user's default engine. News: headline, short snippet, source, link only. Attribution shown. No implied endorsement, no Google/Chrome branding. Visible "For information only. Not investment advice. Prices may be delayed by [X]." Privacy policy matches the code exactly.
9. **Security.** No secrets, strict CSP, all API data untrusted, HTTPS only, validate responses, `rel="noopener noreferrer"`, `npm audit`.
10. **Listing assets.** Clear unique title; summary of 132 characters or fewer; detailed description; single purpose; justification per permission; 3-5 real 1280x800 screenshots; 440x280 tile; 1400x560 marquee; 128px icon that reads at 16px. No superlatives, no keyword stuffing, no claims the product can't back up.

## Step 3: Fix
Merge and deduplicate. Accessibility and correctness win. Order: crashes, security/policy/legal, functional bugs, performance, accessibility, UX, visual polish, copy, nice-to-haves. Every bug fix gets a regression test. Run `npm run verify` after each group; never commit with a failing check.

## Step 4: Independent verification, then repeat
A fresh QA subagent with only the project map and the built extension re-runs the bug matrix and accessibility scan, then uses it as a first-time user. Fix and repeat until clean or time runs low.
**Release bar:** zero failing tests, zero console errors, zero axe violations, Lighthouse accessibility and best practices 100 (or a documented reason).

## Step 5: Leave it ready
- A clean `.zip` with `npm run verify` passing. Listing text and images in `store/`.
- `SUMMARY.md`, one page, plain English, no checklists: ready to submit, yes or no and why; biggest improvements; decisions made for the owner; what needs the owner (at most 5 lines); what could not be verified.
