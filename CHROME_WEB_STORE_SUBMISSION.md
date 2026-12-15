# Chrome Web Store submission

Text to paste into the [developer dashboard](https://chrome.google.com/webstore/devconsole). It describes the store version (`dist/ai-terminal-store-1.0.0.zip`). Upload that file, never the whole project folder.

## Package
Build it with `node scripts/build-store.mjs`. For each update, first raise `version` in `store/manifest.json`.

The name and the short description come from `store/manifest.json`:
- **Name (40 characters):** AI Terminal: New Tab for the AI Industry
- **Short description (131 characters):** Follow the AI industry from your New Tab page: a daily briefing, lessons with exercises, and filings from 30 companies. No account.

## Store listing

Written to avoid the most common rejections: it names only the three services it must credit, uses "AI" five times outside the name, and makes no claim such as "best" or "free".

**Description**
```
AI Terminal replaces your New Tab page with one screen for following the AI industry and learning how it works. It is a reading page, not a coding tool or a command line.

WHAT IT DOES
• A daily briefing on the industry's main news, with links to the sources
• Short lessons with exercises, starting from the basics, and a glossary
• Pages for 30 companies: results, guidance and US securities filings
• Headlines, posts from the main research labs' own blogs, and new papers
• A search box that finds companies, articles and terms on the page, and sends a search to your usual search engine only when you ask it to

WHO IT IS FOR
People who know business or finance and want to understand AI without a technical background. Financial terms are not explained; technical ones are.

SETUP
1. Add the extension and open a new tab.
2. If your browser asks, keep the new page.
3. In Settings, choose the companies to follow. A name for the greeting is optional.

PRIVACY
There is no account, advertising or analytics. Your name, followed companies, lesson progress and answers stay in your browser. The extension cannot see the pages you visit. Content comes directly from public sources, which see your IP address and, on a company page, which company you opened.

PLEASE NOTE
• The briefing, company notes and lessons are written by AI (Claude, made by Anthropic) from public sources. A person does not review each line. They can be wrong, so check the linked source.
• Charts and quotes come from TradingView. US prices are 15 minutes late.
• This is general information, not investment advice.
• English only.

TO UNDO IT
It changes your New Tab page, adds a toolbar button that opens it, and opens it once after installing. Remove the extension and your previous New Tab page returns; the data saved in your browser is deleted with it.

AI Terminal is independent and is not endorsed by the companies it covers or the services it uses.
```

| Field | Value |
|---|---|
| Category | News & Weather, or Education if that is not offered `[CONFIRM: what the list shows]` |
| Language | English |
| Store icon | `icons/icon128.png` |
| Small promo tile (440×280) | `store/listing/tile-440x280.png` |
| Marquee (1400×560) | `store/listing/marquee-1400x560.png` |
| Screenshots (1280×800) | The `screenshot-*.png` files in `store/listing/`, in order. Numbers 3 (a company page) and 4 (Filings) are missing: the SEC refuses the automated browser, so take them in your own Chrome at 1280×800 and save them under those names |
| Homepage URL | `https://oliverhe.com/ai-terminal/` |
| Support URL | `https://oliverhe.com/ai-terminal/support.html` |
| Mature content | No |

**Screenshot captions:** 1. The day's AI industry news, with sources. 2. Short lessons, with exercises. 3. Results, guidance and filings for 30 companies. 4. New filings from the companies you follow. 5. No account; your choices stay in your browser.

## Privacy practices

**Single purpose**
```
Replaces the New Tab page with a dashboard for following and learning about the AI industry.
```

**Why `storage` is needed**
```
Caches downloaded public content (feeds, SEC data, the briefing and lessons) in chrome.storage.local, so a new tab opens at once and still shows content when a source is down.
```

**Why `search` is needed**
```
Lets the user send a search from the New Tab page's search box to the browser's default search engine. It runs only when the user chooses "Search the web". The extension does not change the search engine, and does not store or receive the query.
```

**Why the host permissions are needed**
```
The New Tab page shows public content that it downloads directly from these sites. It only reads their feeds and public data files. It runs no code on any website and cannot see the user's browsing.
• data.sec.gov, www.sec.gov: company filings, financial data and past closing prices
• techcrunch.com: AI headlines from its RSS feed
• openai.com, deepmind.google, about.fb.com, engineering.fb.com, blogs.nvidia.com, mistral.ai: RSS feeds of AI lab posts
• hn.algolia.com: Hacker News discussions
• export.arxiv.org: research papers
• raw.githubusercontent.com: the briefing, company notes and lessons, as JSON text files
```

**Remote code:** No, I am not using remote code. The files from GitHub are text in JSON. They are checked before use, shown as plain text and never run. Price charts are TradingView pages shown in a sandboxed iframe (www.tradingview-widget.com); the frame is isolated from extension APIs and the extension cannot read it.

**Data usage**
- Nothing is sent to us. However, Google's [FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) counts data kept only on the device as "handled". The cautious answer is to tick **Personally identifiable information**, for the optional name. `[CONFIRM: read the wording beside the boxes. If it asks only about data that leaves the device, tick nothing]`
- Leave every other category unticked.
- Tick all three certifications. All are true of this code: no sale or transfer to third parties outside approved uses, no unrelated use, no use for creditworthiness or lending.

**Privacy policy URL:** `https://oliverhe.com/ai-terminal/privacy.html` (it must be online first)

## Distribution

| Field | Value |
|---|---|
| Payment | Free |
| Visibility | Public. Choosing Private with your own address first lets you try the real listing |
| Regions | Canada only. This includes Quebec; the store works by country |
| Trader status | Probably **non-trader**: an individual offering a free extension, not a business. That changes if you charge, carry ads or run it as a business. A trader's contact details are shown publicly. [Google's explanation](https://developer.chrome.com/docs/webstore/program-policies/trader-disclosure) |

## Test instructions
```
Install and open a new tab. No account is needed. Content loads within about 10 seconds. Price charts are TradingView widgets shown in a frame; no TradingView code runs in the extension. Click a company on the left for its page, "Learn AI" for lessons, and "Settings" for privacy information and data deletion.
```

## Before you press Submit
1. TradingView: you decided on 14 December 2026 to launch without waiting for its answer. If it objects, turn the widgets off (`widgets` in `store/config/edition.js`) and send an update.
2. The privacy policy page opens, shows your contact address and has no `[CONFIRM]` text.
3. You have loaded `dist/store` yourself and used it for a day.
4. The [program policies](https://developer.chrome.com/docs/webstore/program-policies/policies) have not changed in a way that matters.
5. In the submission window, untick automatic publishing if you want to choose the moment yourself.
