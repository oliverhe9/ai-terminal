# What only you can do

In order. Items 1 to 4 come before you submit.

## Before launch
1. **Decide whether the store version is worth launching as it is.** Load `dist/store` (Chrome → `chrome://extensions` → Load unpacked) and use it for a day. Company pages and the Prices tab show TradingView's prices, 15 minutes late.
2. **Ask TradingView about its widgets (optional).** You decided on 14 December 2026 to launch without waiting for an answer. Asking is still worthwhile. They are free, but the rules do not mention browser extensions. Send this through their contact form or support, from your own account:
   > Subject: Using your free widgets in a free Chrome extension
   >
   > Hi, I'm an individual developer in Canada. I'm about to publish a free Chrome extension, AI Terminal, that helps people follow and learn about the AI industry. It has no ads, accounts or paid features.
   >
   > It shows two of your widgets, Symbol Overview and Market Quotes, in iframes from tradingview-widget.com. Your logo and a credit link to TradingView stay visible. No TradingView code or data is copied into the extension.
   >
   > Is this allowed under your terms? Is there anything I should change, such as the attribution?
   >
   > Thank you,
   > Oliver He

   If they say no, tell me. Turning the widgets off is one setting, and the SEC prices stay.
3. **Protect the accounts.** Whoever gets into them can reach every user.
   - 2-step verification is on for GitHub and Google. Prefer a passkey or an app over text messages, and save the backup codes offline.
   - Turn it on for your Claude account's sign-in as well: its daily task writes what users read.
   - Consider a separate Google account used only for publishing. The store account's email cannot be changed later.
   - On GitHub, under **Settings → Code security**, turn on secret scanning, push protection and private vulnerability reporting. Under **Settings → Rules**, block force pushes to and deletion of `main` and `claude/daily-update`. Do not require pull requests on `claude/daily-update`, or the daily task will stop working.
4. **Register, pay and submit.** Follow `CHROME_WEB_STORE_SUBMISSION.md`. I cannot create the account or pay for you.

5. **Have a lawyer read the privacy policy and terms when you can.** You chose to launch without it. The questions are in `AUDIT_REPORT.md`.

## Know this scam
Developers of popular extensions are often sent emails saying "your extension violates policy and will be removed", with a link that asks for access to their account. Never use such a link. Type the dashboard address yourself; real notices are shown there. Never approve an app that asks to "see, edit or publish" your extensions.

## After launch
6. **Read the briefing most days.** It goes to everyone without review. If something is wrong, tell me, or pause the task at [claude.ai/code/routines](https://claude.ai/code/routines).
7. **Keep one page of notes on any privacy incident:** date, what happened, who was affected, what you did. Quebec requires such a register from businesses.
8. **Answer takedown or privacy requests** within the times promised on the website (5 business days for a reply, 30 days for privacy requests).
9. **When a feature touches data**, ask for `DATA_MAP.md`, the privacy policy and the Settings page to be updated together.
10. **Before you charge money, add ads or expand beyond Canada,** come back to this audit. Trader status, the privacy laws that apply and some source terms all change.

## Not needed now
A business name, cookie banner, refund policy, CASL consent, processor contracts and API key rotation. There are no sales, cookies, marketing emails, servers or keys of ours.
