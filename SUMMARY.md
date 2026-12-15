# AI Terminal: launch summary

## Is it ready?

Yes, with two screenshots still to take. The store version is in `dist/ai-terminal-store-1.0.0.zip` (built from the branch `launch-polish`). It passes every check I could run. That means 38 logic tests and 19 browser tests that load the real extension in Chrome with every source faked: first run, every page, all 30 companies, failing and garbage sources, hostile text, damaged saved data, offline, several tabs, and Delete my data. It also means no accessibility problems found by axe in either theme, Lighthouse 100 for accessibility and for best practices on every page, a clean lint, and a check that calls every live source. A fresh tester who saw only the project map and the built extension went through it last. They found seven problems, the worst being that at 200% zoom the company list hid the page you had just opened. All seven are fixed and the checks were run again.

Whether it gets the Featured badge is Google's call, made by people. The things they say they look for are in place: one clear purpose, a listing that matches the product, permissions it uses, a privacy policy that matches what it does, accessibility, and polish.

## The biggest improvements

- **It no longer breaks when something goes wrong.** Damaged settings used to empty the company list, and old or damaged saved data could blank a whole page. A dead source left a panel loading forever, and offline the filings took three minutes to say so. All of these now fail gently, each with a test.
- **It is kinder to the sites it reads.** With thousands of readers, the old timing would have sent the SEC about 9 million requests a day, enough to get the extension blocked. It now checks filings in small batches, only for companies not checked recently, and refreshes everything less often.
- **It teaches more.** Each briefing story links to the terms and the lesson that explain it, beginners get the foundations first, and the glossary covers more terms.
- **It works for more people.** It has a light theme, works by keyboard and with screen readers and Windows high-contrast mode, and fits narrow windows and 200% zoom.
- **The listing is ready.** It has a new icon, promo tile, marquee and three screenshots. The name, summary and description were written to avoid the common reasons for rejection: keyword stuffing, naming many brands, and unused permissions.

## Decisions I made for you

- **Web search is back in the store version, as an explicit choice.** Google requires a New Tab page that offers search to use the reader's own search engine. It goes through Chrome to that engine and never reaches us. The personal version still has none. CLAUDE.md still says "no web search", and I have asked you to approve that one-line change.
- **Escape no longer jumps to Home**, because it lost the reader's place. Chrome's Back button still works.
- **Segment headings in the store version are labels, not collapsible**, so every company is always listed.
- **The store version refreshes less often:** news every 15 minutes, lab posts hourly, papers twice a day, and filings every 30 minutes during SEC hours.
- **Briefing rules:** no first person and no calls on a stock. I edited today's briefing and the daily task's instructions to match.
- **The career lesson was renamed** "Showing what you can do with AI", because it was written to you.

## What needs you

1. Take screenshots 3 (a company page) and 4 (Filings) in your own Chrome at 1280×800 and save them in `store/listing/`. The SEC refuses automated browsers, so mine came out empty.
2. Republish the website so the live privacy policy matches (`node scripts/build-site.mjs`, then push the Personal Website).
3. Merge `launch-polish` into `main` when you are happy, then upload the zip and fill in the listing from `CHROME_WEB_STORE_SUBMISSION.md`.
4. In the form, answer the two `[CONFIRM]` points in the submission notes (category: News & Weather, else Education; the data-use boxes), and approve the CLAUDE.md change about web search.

## What I could not check

- The real Chrome Web Store review, and whether the listing text fits their form exactly.
- The SEC price chart's text description. The faked sources do not include SEC price files.
- How it behaves with thousands of real readers. The request numbers are estimates from one browser.
- TradingView's frames with a live connection in the automated tests; they were checked by hand and in the screenshots.
- Screen readers by ear. The checks are automated (axe, Lighthouse) plus keyboard tests.

## Known small things left

- If TradingView's site is down while you are online, its frame shows Chrome's grey error page. The extension cannot see inside the frame to replace it.
- Very long headlines are not shortened.
- Search ranks short queries such as "a" in list order, not by how well they match.
