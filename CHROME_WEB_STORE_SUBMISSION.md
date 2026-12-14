# Chrome Web Store submission

Text to paste into the [developer dashboard](https://chrome.google.com/webstore/devconsole). It describes the store version (`dist/ai-terminal-store-1.0.0.zip`). Upload that file, never the whole project folder.

## Package
Build it with `node scripts/build-store.mjs`. For each update, first raise `version` in `store/manifest.json`.

The name and the short description come from the manifest:
- **Name:** AI Terminal
- **Short description:** Follow and learn about the AI industry in every new tab: lessons, a daily briefing, company filings and AI lab news.

## Store listing

**Description**
```
AI Terminal replaces your New Tab page with one screen for following and learning about the AI industry.

WHAT YOU GET
• A daily briefing on the main AI industry news, with links to the sources
• AI lessons for people without a technical background, each with exercises
• 30 company pages with results, guidance and filings from the US Securities and Exchange Commission
• Price charts and quotes from TradingView, 15 minutes late
• Prices in the company list if you add your own free Twelve Data key (optional)
• Posts from OpenAI, Google DeepMind, Meta, NVIDIA and Mistral
• AI research papers from arXiv, headlines from TechCrunch and discussions from Hacker News
• A glossary of AI terms

GOOD TO KNOW
• The briefing, company notes and lessons are written by AI (Claude, made by Anthropic) from public sources. They can be wrong, so check the source before relying on them.
• This is general information for learning. It is not investment advice.
• Share prices are delayed. They are not for trading.
• It is in English only.

PRIVACY
No account needed, no ads, no tracking. Your name, lesson progress and answers stay in your browser. If you add a Twelve Data key, it is sent only to Twelve Data. The extension cannot see the pages you visit. To show content, your browser contacts the sites above, which can see your IP address, as with any website.

It changes your New Tab page and nothing else. Your search engine and address bar stay the same. To undo it, remove the extension.

AI Terminal is free and independent. It is not affiliated with or endorsed by Google, Anthropic or any company or publisher it covers. Names and trademarks belong to their owners.
```

| Field | Value |
|---|---|
| Category | News & Weather, or Education if that is not offered `[CONFIRM: what the list shows]` |
| Language | English |
| Store icon | `icons/icon128.png` |
| Screenshots (1280×800) | The five files in `store-assets/`, in order |
| Homepage URL | `https://oliverhe.com/ai-terminal/` |
| Support URL | `https://oliverhe.com/ai-terminal/support.html` |
| Mature content | No |

**Screenshot captions**, if you want them: 1. Briefing, AI labs and lessons on one screen. 2. Lessons with exercises. 3. Price charts, results and guidance for 30 companies. 4. Glossary, reading list and papers. 5. Your data stays in your browser.

## Privacy practices

**Single purpose**
```
Replaces the New Tab page with a dashboard for following and learning about the AI industry.
```

**Why `storage` is needed**
```
Saves downloaded content so a new tab opens at once and works when a source is down. The optional name, view choices and lesson progress are also saved in the browser and sent nowhere. If the user adds their own Twelve Data key for share prices, it is saved in the browser and sent only to Twelve Data.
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

**Remote code:** No, I am not using remote code. The files from GitHub are text in JSON. They are checked before use, shown as plain text and never run.

**Data usage**
- Nothing is sent to us. However, Google's [FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) counts data kept only on the device as "handled". The cautious answer is to tick **Personally identifiable information**, for the optional name. `[CONFIRM: read the wording beside the boxes. If it asks only about data that leaves the device, tick nothing]`
- Tick **Authentication information**: a user may save their own Twelve Data API key, which is sent only to Twelve Data to fetch prices for that user.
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
Install and open a new tab. No account is needed. Content loads within about 10 seconds. Price charts are TradingView widgets shown in a frame; no TradingView code runs in the extension. Prices in the company list are optional and need a free key from twelvedata.com, entered in Settings. Click a company on the left for its page, "Learn AI" for lessons, and "Settings" for privacy information and data deletion.
```

## Before you press Submit
1. TradingView: you decided on 14 December 2026 to launch without waiting for its answer. If it objects, turn the widgets off (`widgets` in `store/config/edition.js`) and send an update.
2. Twelve Data has confirmed in writing that its free plan may be used this way. See `I_MUST_DO_MANUALLY.md`.
3. The privacy policy page opens, shows your contact address and has no `[CONFIRM]` text.
4. You have loaded `dist/store` yourself and used it for a day.
5. The [program policies](https://developer.chrome.com/docs/webstore/program-policies/policies) have not changed in a way that matters.
6. In the submission window, untick automatic publishing if you want to choose the moment yourself.
