# What only you can do

In order. Items 1 to 7 come before you submit.

## Before launch
1. **Decide whether the store version is worth launching as it is.** Load `dist/store` (Chrome → `chrome://extensions` → Load unpacked) and use it for a day. Without a key it shows SEC closing prices that are weeks old. To see current prices, create a free Basic account at [twelvedata.com](https://twelvedata.com/pricing) and paste your key in Settings. Never give your key to anyone or put it in a file.
2. **Ask Twelve Data about the price feature.** Their help page allows a free account to run a dashboard only you see. It does not say whether a published extension may let each user do that with their own key. Send their support this, from your own email:
   > I am an individual publishing a free Chrome extension. Each user may enter their own Twelve Data Basic key. Their browser then requests prices directly from your API and shows them only to that user. I receive no data and share no key. Is this allowed under the Basic plan, and do you require any attribution beyond "Data provided by Twelve Data" with a link?

   If they say no, tell me and I will remove the key option. The SEC prices do not depend on it.
3. **Choose the public contact address.** An address at oliverhe.com made for this, or a new Gmail address, keeps spam out of your own inbox. Then build the website in PowerShell, with your address in place of the example:
   ```powershell
   $env:CONTACT_EMAIL="you@example.com"; node scripts/build-site.mjs
   ```
4. **See a lawyer for an hour.** The questions are in `AUDIT_REPORT.md`. Ask about the source terms first. The legal pages stay marked as drafts until then.
5. **Put the privacy, terms and help pages online.** They go at oliverhe.com/ai-terminal/. They wait for item 3, because each shows your contact address, and for item 4.
6. **Protect the accounts.** Whoever gets into them can reach every user.
   - 2-step verification is on for GitHub and Google. Prefer a passkey or an app over text messages, and save the backup codes offline.
   - Turn it on for your Claude account's sign-in as well: its daily task writes what users read.
   - Consider a separate Google account used only for publishing. The store account's email cannot be changed later.
   - On GitHub, under **Settings → Code security**, turn on secret scanning, push protection and private vulnerability reporting. Under **Settings → Rules**, block force pushes to and deletion of `main` and `claude/daily-update`. Do not require pull requests on `claude/daily-update`, or the daily task will stop working.
7. **Register, pay and submit.** Follow `CHROME_WEB_STORE_SUBMISSION.md`. I cannot create the account or pay for you.

## Know this scam
Developers of popular extensions are often sent emails saying "your extension violates policy and will be removed", with a link that asks for access to their account. Never use such a link. Type the dashboard address yourself; real notices are shown there. Never approve an app that asks to "see, edit or publish" your extensions.

## After launch
8. **Read the briefing most days.** It goes to everyone without review. If something is wrong, tell me, or pause the task at [claude.ai/code/routines](https://claude.ai/code/routines).
9. **Keep one page of notes on any privacy incident:** date, what happened, who was affected, what you did. Quebec requires such a register from businesses.
10. **Answer takedown or privacy requests** within the times promised on the website (5 business days for a reply, 30 days for privacy requests).
11. **When a feature touches data**, ask for `DATA_MAP.md`, the privacy policy and the Settings page to be updated together.
12. **Before you charge money, add ads or expand beyond Canada,** come back to this audit. Trader status, the privacy laws that apply and some source terms all change.

## Not needed now
A business name, cookie banner, refund policy, CASL consent, processor contracts and API key rotation. There are no sales, cookies, marketing emails, servers or keys of ours.
