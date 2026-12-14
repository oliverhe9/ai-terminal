# Pre-launch audit report

14 December 2026, branch `launch-audit`. This is not legal advice.

## Result
The store version is technically ready. Four things stand between it and launch: Twelve Data's answer about the optional key, a lawyer's view on the source terms, a public contact address, and the privacy, terms and help pages being online.

There are now two versions from one codebase. Your personal version keeps everything. The store version is built by `scripts/build-store.mjs`, which replaces some files with those in `store/`.

| | Personal | Store |
|---|---|---|
| Closing prices from the SEC, weeks old | No need | Yes |
| Price charts and quotes | Yahoo, live | TradingView's frames, 15 minutes late |
| Prices in the watchlist, movers | Yahoo, live | With the user's own free Twelve Data key |
| Major newspapers | Yes | No |
| Google | Never | Never |
| Lessons, briefing, notes, SEC filings, arXiv, lab posts, TechCrunch, Hacker News | Yes | Yes |
| Search text sent out | To Yahoo | Never |
| Sites contacted | 36, plus a live stream | 12, TradingView when a chart or the Prices tab is opened, and Twelve Data with a key |
| Third-party code | Chart library | Chart library |

## Findings

| | Issue | What was done | Status |
|---|---|---|---|
| 🔴 | Your version's Google News searches, about 80 an hour, very likely led Google to block your network from Google Search | Google removed from both versions. `src/core/http.js` refuses Google addresses and a test checks it. Any site that says "too many requests" is left alone for 30 minutes | Fixed |
| 🟠 | TradingView's widgets are free, but its terms do not mention browser extensions, and do not allow commercial use without an agreement | Logo and credit kept; one setting turns them off | **Accepted by you on 14 December 2026.** Remove the widgets if TradingView objects |
| 🟠 | It is unclear whether Twelve Data's free plan covers a published extension that uses each person's own key | Built, off until a user adds a key | **Open: ask Twelve Data** |
| 🔴 | Yahoo and Google News terms do not allow public use | Left out of the store version (`store/`) | Fixed there |
| 🔴 | FT, WSJ, Bloomberg, NYT, CNBC, Globe, The Verge, Ars Technica: feed terms could not be confirmed. MIT Technology Review, Anthropic's site and Hugging Face: terms restrict reuse or automated reading | Left out of the store version | Fixed there |
| 🟠 | Terms of the sources that remain are not all clear. See "Sources kept" | Chosen conservatively | **Open: lawyer** |
| 🟠 | Search text went to Yahoo while typing, without notice | Store version searches only in the browser (`src/ui/search.js`) | Fixed there |
| 🟠 | No privacy policy or terms | Written, as drafts (`site/pages.mjs`), and linked from Settings | **Open: lawyer, publish** |
| 🟠 | AI-written text was not labelled | Notice on the briefing, notes and lessons; explained in Settings and the listing | Fixed |
| 🟠 | Chrome's own icon on the tab | Store version uses its own icon and title | Fixed |
| 🟠 | Whoever controls the GitHub or Claude account can change what users read | Cannot be fixed in code. Text is checked for format and cannot run | **Open: you** |
| 🟠 | Everyone was greeted as Oliver | Optional name in Settings | Fixed |
| 🟡 | No way to delete saved data | "Delete my data" in Settings | Fixed |
| 🟡 | A bad search pattern in a lesson could freeze the page | Such patterns are refused (`src/lib/content.js`) | Fixed |
| 🟡 | No explicit content policy | Strict one in `store/manifest.json`: own code only, connections to the 12 sites and Twelve Data only, and frames from TradingView only | Fixed |
| 🟡 | Accessibility: tabs needed a mouse, faint focus outline, low contrast, unlabeled parts, broken at 200% zoom | Fixed in both versions (`src/ui/parts.js`, `search.js`, `css/`) | Fixed |
| 🟡 | README said no cookies are sent, which is unproven for Yahoo's live stream | Corrected. The store version has no stream | Fixed |
| 🟡 | Quebec is part of Canada, so French-language rules may apply | Not done | **Open: you decide** |
| 🟡 | `CLAUDE.md`, public on GitHub, describes your background and job search | Not changed | **Open: you decide** |
| 🟡 | The public repository still holds the personal version, which uses the restricted sources | Not changed. Making it private would also stop the daily content, which is read from it | **Open: lawyer** |
| 🟢 | No license on the code, so others have no right to reuse it | Left as is, which is the protective default | Your choice |

Correction to the first inventory: it reported about 100 quoted passages from releases and press. Nearly all are sample dialogue in the lessons. The company notes contain one short quotation.

## Sources kept in the store version

| Source | What its terms say | Risk |
|---|---|---|
| SEC | Free to use, at most 10 requests a second; the extension spaces them. It also asks automated tools to name a contact, which a page in a browser cannot do. Its content [may be copied](https://www.sec.gov/privacy.htm). It does not guarantee its closing prices: all 539 checked matched Yahoo's | Low |
| TradingView widgets | [Free](https://www.tradingview.com/widget/), meant for other people's sites, and the credit must stay. Nothing on extensions | Medium until they answer |
| Twelve Data | Free plan is for one person's own use. Nothing on published software that uses the reader's key | Medium until they answer |
| arXiv | Paper details are free to use | Low |
| TechCrunch | Feed may be shown with attribution and links, unchanged and without ads | Low |
| NVIDIA | Feeds are offered free for non-commercial use. This rests on a summary of a long page; check it | Low while free |
| Google DeepMind, Meta | They publish feeds; no specific terms found | Medium |
| OpenAI, Mistral | They publish feeds, but their general terms restrict automated extraction. Whether that covers a feed is unclear | Medium |
| Hacker News search (Algolia) | A public service; no terms found | Medium |
| GitHub | Hosts our files. Heavy automated traffic is not allowed | Low at small scale |

## Your checklist items that do not apply
There is no server, database, sign-in, payment, form, upload, user content, email list, analytics, cookie, advertising, embed, content script or message handler. The one key is the user's own, kept in their browser. So sections 1B, 3.3 (cookies), 3.4 (refunds), 3.5 (form consent) and 3.7 (analytics) need nothing now. The pages carry a content policy of their own, and Vercel supplies HTTPS.

## Laws, in one line each
Best reading, for the lawyer to confirm.

| Law | Applies? |
|---|---|
| PIPEDA (Canada) | Probably not: it covers [commercial activity](https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/pipeda_brief/), and this is free. The policy follows its principles anyway |
| Law 25 (Quebec) | Unclear for a free personal project; it covers enterprises. The policy names you as the person in charge. No impact assessment looks necessary, since you collect nothing |
| Charter of the French Language (Quebec) | Unclear, for the same reason. Its official site was down, so this was not checked. French versions would remove the doubt |
| CASL | No commercial messages are sent. Applies the day you start a newsletter |
| AODA (Ontario) | Aimed at organizations with staff. WCAG 2.1 AA is the target anyway |
| Competition Act | Applies to claims made to the public. The listing has no statistics, reviews or superlatives |
| Securities law (Ontario) | General information, not tailored advice, with notices. Worth confirming, as it covers named stocks |
| GDPR, ePrivacy, CCPA, COPPA, ADA | Not while it is offered only in Canada. Check before expanding |
| EU trader rules | The store asks for a declaration anyway. Probably non-trader |

## Questions for you
1. `[CONFIRM: contact]` Which address should the public see?
2. Answered: you pay yearly for oliverhe.com, so it is yours while you renew it. The website goes at oliverhe.com/ai-terminal/, as you chose.
3. `[CONFIRM: French]` Do you want French versions of the website and listing?
4. `[CONFIRM: data box]` See "Data usage" in `CHROME_WEB_STORE_SUBMISSION.md`.
5. `[CONFIRM: email retention]` The policy promises to delete support email within 24 months. Will you do that?

## Questions for a lawyer (one hour)
1. May a free public extension show headlines and links from the feeds marked Medium above?
2. Do the notes on named public companies, written by AI and labelled as not advice, raise any issue under Ontario securities law or defamation law?
3. Is a free extension by an individual an "enterprise" for Quebec's Law 25 and French-language rules?
4. Are the warranty, liability and governing-law sections enforceable against consumers in Ontario and Quebec?
5. Does keeping the personal version in a public repository create a risk with Yahoo or the newspapers?
6. Who owns text written by AI, and should the terms say more about it?
