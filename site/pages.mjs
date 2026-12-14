// The public website: what AI Terminal is, its privacy policy, terms and help.
// scripts/build-site.mjs turns this into HTML. `mail` is the contact address, which is not kept here.
//
// Every statement must match what the extension does. When a feature starts to read, store or send
// something new, update DATA_MAP.md, the privacy policy below and src/ui/pages/settings.js together.
const UPDATED = '14 December 2026';
const DRAFT = '<p class="draft"><strong>Draft generated for review. Not legal advice. Have a lawyer review before relying on it.</strong></p>';
const DATED = `<p class="soft">Last updated: ${UPDATED}. Version 1.</p>`;
const HISTORY = `<h2>Version history</h2>
<ul><li>Version 1, ${UPDATED}: first version.</li></ul>`;

const table = (label, head, rows) => `<div class="scroll" tabindex="0" role="region" aria-label="${label}"><table>
<thead><tr>${head.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead>
<tbody>
${rows.map((r) => `<tr>${r.map((t) => `<td>${t}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>`;

// frontOnly: the front page goes online before the pages that need a contact address.
export const pages = (mail, { frontOnly = false } = {}) => [
  {
    file: 'index.html',
    title: 'AI Terminal: follow and learn about the AI industry',
    description: 'A free Chrome extension that shows AI lessons, a daily briefing, company filings and AI lab news in every new tab.',
    body: `
<h1>Follow and learn about the AI industry in every new tab</h1>
<p>AI Terminal is a free Chrome extension that replaces your New Tab page with one screen about the AI industry. It is not in the Chrome Web Store yet.</p>
<img src="screenshot.png" width="1280" height="800" alt="The AI Terminal home page: a list of companies with their next results dates, a daily briefing, posts from AI labs, and AI lessons.">
<h2>What you get</h2>
<ul>
  <li><strong>A daily briefing</strong> on the main AI industry news, with links to the sources.</li>
  <li><strong>AI lessons</strong> for people without a technical background, with exercises.</li>
  <li><strong>30 company pages</strong> with results, guidance and filings from the US Securities and Exchange Commission.</li>
  <li><strong>Posts and papers</strong> from AI labs, arXiv, TechCrunch and Hacker News.</li>
</ul>
<p>Price charts and quotes come from TradingView and are 15 minutes late.</p>
<h2>Good to know</h2>
<ul>
  <li><strong>Written by AI.</strong> The briefing, company notes and lessons are written by Claude, an AI model made by Anthropic, from public sources. They can be wrong. Check the source before relying on them.</li>
  <li><strong>Not advice.</strong> This is general information for learning, not investment or other professional advice.</li>
  <li><strong>Private.</strong> There are no accounts, ads or tracking.${frontOnly ? '' : ' See the <a href="privacy.html">privacy policy</a>.'}</li>
  <li><strong>Independent.</strong> AI Terminal is not affiliated with or endorsed by Google, Anthropic or any company or publisher it covers.</li>
</ul>`,
  },
  {
    file: 'privacy.html',
    title: 'Privacy policy: AI Terminal',
    description: 'What the AI Terminal extension and website do with data.',
    body: `
<h1>Privacy policy</h1>
${DATED}
${DRAFT}
<h2>The short version</h2>
<ul>
  <li>We do not collect personal information through the extension. We run no server that receives anything from it.</li>
  <li>What you enter stays in your browser.</li>
  <li>To show content, your browser contacts the sites listed below, and they can see your IP address, as with any website.</li>
  <li>There are no accounts, ads, analytics or tracking. The extension cannot see the pages you visit.</li>
</ul>
<h2>Who we are</h2>
<p>AI Terminal is made by Oliver He, an individual in Ontario, Canada, who is also the person responsible for the protection of personal information. “We” means Oliver He. Contact: ${mail}.</p>
<h2>The extension</h2>
<h3>Kept in your browser</h3>
${table('Data kept in your browser', ['What', 'Why', 'How long'], [
    ['The name you enter, if any', 'The greeting', 'Until you press “Delete my data” on the Settings page or remove the extension'],
    ['Lessons finished and answers to exercises', 'To show your progress', 'The same'],
    ['View choices, such as closed groups', 'To keep the page as you left it', 'The same'],
    ['The time of your last visit', 'To mark new items', 'The same'],
    ['Your Twelve Data key, if you add one, and the prices it brings', 'To show current share prices', 'Until you press “Remove key and its prices”, or as above'],
    ['Downloaded news, filings, papers and lessons', 'To show the page at once', 'Until replaced or deleted as above. Company pages you opened are dropped once about 3 days old, the next time you open a tab'],
  ])}
<p>None of this is sent to us. The only item sent to anyone is the Twelve Data key, which goes to Twelve Data and nowhere else. Text typed in the extension’s search box is matched inside your browser and is not sent anywhere.</p>
<h3>Sites your browser contacts</h3>
<p>The extension asks these sites for public content while a tab is open. Each receives your IP address, your browser type and which file was requested. The extension sends no cookies, name or identifier, apart from the key you may give it for Twelve Data. Those sites handle the request under their own privacy policies.</p>
${table('Sites your browser contacts', ['Site', 'For'], [
    ['US Securities and Exchange Commission (sec.gov)', 'Filings, results and past closing prices. Opening a company page requests that company’s filings, so the request shows which company it is'],
    ['GitHub (raw.githubusercontent.com)', 'Our briefing, company notes and lessons'],
    ['TechCrunch', 'Headlines'],
    ['OpenAI, Google DeepMind, Meta (about.fb.com and engineering.fb.com), NVIDIA, Mistral', 'Their public posts'],
    ['arXiv', 'Research papers'],
    ['Algolia (hn.algolia.com)', 'Hacker News discussions'],
    ['TradingView (tradingview-widget.com), when you open a company page or the Prices tab', 'Price charts and quotes, shown in a frame that TradingView runs. It receives your IP address, the extension’s address and which companies are shown. It <a href="https://www.tradingview.com/widget-docs/faq/data/">says</a> its widgets set no cookies and that it keeps IP addresses only briefly. We cannot see what you do in the frame. Its <a href="https://www.tradingview.com/privacy-policy/">privacy policy</a> applies'],
    ['Twelve Data (api.twelvedata.com), <strong>only if you add your own key</strong>', 'Share prices. It receives your key and the companies whose prices are shown, so it can link these requests to your Twelve Data account. Its <a href="https://twelvedata.com/privacy">privacy policy</a> applies'],
  ])}
<p>If you click a link, that site opens in a new tab and its own policy applies.</p>
<h3>AI</h3>
<p>The briefing, notes and lessons are written with Claude, an AI model made by Anthropic, before they reach you. Nothing about you or typed by you is sent to an AI provider.</p>
<h3>Limited Use</h3>
<p>The use of information received by this extension complies with the Chrome Web Store User Data Policy, including the Limited Use requirements. We do not sell or transfer user data, use it for anything other than the extension’s single purpose, or use it to judge creditworthiness or for lending.</p>
<h2>This website</h2>
<p>This site sets no cookies, has no forms and uses no analytics. It is hosted by Vercel, which collects visitors’ IP addresses, approximate location and system details, under its <a href="https://vercel.com/legal/privacy-policy">privacy policy</a>.</p>
<h2>When you write to us</h2>
<p>We receive your address and what you write, and use them only to answer and to fix the problem. Email is handled by Google (Gmail). We delete messages within 24 months of the last reply unless the law requires us to keep them. We do not send marketing email.</p>
<h2>The Chrome Web Store</h2>
<p>Google runs the store and may give us totals, such as the number of installs by country. These do not identify you. Reviews you post there are public.</p>
<h2>Outside Canada</h2>
<p>GitHub, Google, Vercel and most of the sites above are in the United States or elsewhere outside your province. Information they receive may be processed there and be subject to the laws of that place.</p>
<h2>Security</h2>
<p>All requests for content use encrypted connections (HTTPS). The extension runs only the code in its package and never downloads code. No system is perfectly secure. If an incident involving personal information creates a risk of serious injury, we will notify the people affected and the authorities as the law requires.</p>
<h2>Your rights</h2>
<p>Data in your browser is under your control: use “Delete my data” on the Settings page, or remove the extension. For anything you sent us, you may ask to see it, correct it, receive a copy, have it deleted, or withdraw your consent. Contact: ${mail}. We answer within 30 days and may first check that the request is yours.</p>
<p>You may also complain to the <a href="https://www.priv.gc.ca/en/report-a-concern/">Office of the Privacy Commissioner of Canada</a> or, in Quebec, to the <a href="https://www.cai.gouv.qc.ca/">Commission d’accès à l’information</a>.</p>
<h2>Children</h2>
<p>AI Terminal is meant for adults and is not directed at children under 16. We do not knowingly receive information from them. If a child has written to us, tell us and we will delete it.</p>
<h2>Changes</h2>
<p>We will post changes here with a new date. If a future version would collect personal information, it will tell you in the extension and ask first.</p>
${HISTORY}`,
  },
  {
    file: 'terms.html',
    title: 'Terms of use: AI Terminal',
    description: 'The terms for using the AI Terminal extension and website.',
    body: `
<h1>Terms of use</h1>
${DATED}
${DRAFT}
<p>These terms cover the AI Terminal Chrome extension and this website. They are also the licence agreement for the extension. They are between you and Oliver He, an individual in Ontario, Canada (“we”). By installing the extension or using the site, you agree to them. If you do not agree, please remove the extension.</p>
<h2>1. Rights these terms do not change</h2>
<p><strong>Consumer protection law gives you rights that no contract can take away.</strong> If any part of these terms conflicts with such a law where you live, including the consumer protection laws of Ontario and Quebec, that law applies and the part does not.</p>
<h2>2. What you may do</h2>
<p>The extension is free. We give you a personal, non-exclusive, non-transferable licence to install and use it. Please do not:</p>
<ul>
  <li>break the law with it, or use it to disrupt the sites it reads;</li>
  <li>sell it, or republish its briefing, notes or lessons as your own;</li>
  <li>present it, or a changed copy, as made or approved by us when it is not.</li>
</ul>
<h2>3. Not advice</h2>
<p>AI Terminal is for learning and general information. It is not investment, financial, legal, tax or other professional advice, and nothing in it is an offer or recommendation to buy or sell anything. We are not registered as advisers. Words such as “beat” or “missed” compare a company’s results with its own earlier guidance and are not ratings.</p>
<h2>4. Written by AI</h2>
<p>The briefing, company notes, lessons and exercises are written by an AI model from public sources. Other figures are picked out of filings by software. Price charts and quotes come from TradingView and are delayed. Past closing prices come from SEC files, whose accuracy the SEC does not guarantee, and may be weeks old. Both can be wrong, incomplete or out of date. Check the original source before you rely on anything.</p>
<h2>5. Other people’s content</h2>
<p>Headlines, filings, papers and linked pages belong to their owners and come from their sites. We do not control them and are not responsible for them. A headline appearing here does not mean that we endorse its publisher, or that it endorses us.</p>
<p>If you add a Twelve Data key, your agreement with Twelve Data covers the prices. Its free plan is for your own use only, so do not share or republish them.</p>
<h2>6. Ownership</h2>
<p>Oliver He owns the extension’s code, design and original content, as far as the law recognizes ownership in them, except for third-party material listed under <a href="notices.html">Sources and licences</a>. You keep everything you type into it. You cannot publish content through it.</p>
<h2>7. Changes and availability</h2>
<p>Sources may stop working and features may change. We may update or stop offering the extension. You may stop using it at any time by removing it. Your licence ends if you seriously break these terms.</p>
<h2>8. No warranty</h2>
<p>As far as the law allows, the extension and site are provided “as is” and “as available”, without warranties or conditions of any kind, including about accuracy, fitness for a purpose or uninterrupted service.</p>
<h2>9. Limits on liability</h2>
<p>As far as the law allows, we are not liable for indirect or consequential losses, lost profits, or investment or trading losses connected with the extension or site, and our total liability is limited to 100 Canadian dollars. This does not limit liability that the law does not allow us to limit, such as for intentional or gross fault, or for bodily injury. <strong>If you are a consumer in Quebec, sections 8 and 9 do not limit our liability for our own acts.</strong></p>
<h2>10. Business use</h2>
<p>If you use the extension for a business, you agree to cover our reasonable costs if someone makes a claim against us because you broke these terms or the law. This section does not apply to consumers.</p>
<h2>11. Law and disputes</h2>
<p>The laws of Ontario and the federal laws of Canada that apply there govern these terms, and disputes go to the courts of Ontario. If you are a consumer, you may also rely on the laws and courts of the province where you live. Please write to us first; most problems can be solved that way.</p>
<h2>12. Changes to these terms</h2>
<p>We will post changes here at least 30 days before they take effect, and say in the version history what changed. If you do not accept a change, you may remove the extension before then at no cost.</p>
<h2>13. General</h2>
<p>If part of these terms cannot be enforced, the rest still applies. If we do not enforce a term once, we may still do so later.</p>
<h2>14. Contact</h2>
<p>Oliver He, ${mail}</p>
${HISTORY}`,
  },
  {
    file: 'accessibility.html',
    title: 'Accessibility: AI Terminal',
    description: 'How accessible AI Terminal is and how to report a problem.',
    body: `
<h1>Accessibility</h1>
${DATED}
<p>We want everyone to be able to use AI Terminal. Our target for the extension and this site is WCAG 2.1 level AA.</p>
<h2>What has been done</h2>
<ul>
  <li>The extension can be used with the keyboard, with a visible focus outline.</li>
  <li>Its main pages were checked for contrast, names and structure with axe-core, an automated tool. No known problems remained on ${UPDATED}.</li>
  <li>It works in one column at 200% zoom.</li>
  <li>Animations stop if your system asks for reduced motion.</li>
</ul>
<h2>Known limits</h2>
<ul>
  <li>It has not been tested by people who use screen readers, and automated tools miss some problems.</li>
  <li>The extension’s text is small by design. Zoom with Ctrl and + (⌘ and + on a Mac).</li>
  <li>The extension has a dark colour scheme only.</li>
  <li>Sites we link to may not be accessible.</li>
</ul>
<h2>Tell us about a problem</h2>
<p>Contact ${mail} and say what you were doing and which browser or assistive technology you use. We aim to answer within 5 business days. If you need information from the extension in another format, ask and we will help.</p>`,
  },
  {
    file: 'support.html',
    title: 'Help and contact: AI Terminal',
    description: 'How to get help with AI Terminal, report a problem or remove the extension.',
    body: `
<h1>Help and contact</h1>
<p>Contact ${mail}. One person answers, usually within 5 business days. You can also <a href="https://github.com/oliverhe9/ai-terminal/issues">report a problem on GitHub</a>; posts there are public.</p>
<h2>Common questions</h2>
<h3>How do I get Chrome’s own New Tab page back?</h3>
<p>Open <code>chrome://extensions</code>, find AI Terminal, and switch it off or choose Remove. Removing it also deletes everything it saved.</p>
<h3>How do I delete my answers and progress but keep the extension?</h3>
<p>Open Settings in AI Terminal and choose “Delete my data”.</p>
<h3>A panel says “STALE” or “Source busy”. What does that mean?</h3>
<p>That site did not answer. You are seeing the last saved copy, and it retries by itself.</p>
<h3>Why are the share prices late?</h3>
<p>TradingView’s free charts and quotes are 15 minutes late, because exchanges charge for showing real-time prices. Prices under “SEC closes” come from public files that appear two to six weeks late.</p>
<h3>How do I see prices in the list of companies?</h3>
<p>Create a free Basic account at <a href="https://twelvedata.com/pricing">twelvedata.com</a>, for your own personal use. Copy the API key it gives you into Settings in AI Terminal. Prices fill in over about six minutes and then update about every 25 minutes while the market is open. You can remove the key there at any time.</p>
<h3>Something in a note or lesson is wrong.</h3>
<p>Please tell us which page and what the source says, so that we can correct it.</p>
<h2>Security problems</h2>
<p>Please report them privately, not in a public GitHub post, and give us time to fix them before telling others.</p>
<h2>Copyright and trademark concerns</h2>
<p>If you own content that appears in AI Terminal and object to it, write to us with the page, what you own, and how to reach you. We will look promptly, and remove it if it should not be there. Publishers may also ask us to stop reading their feed.</p>`,
  },
  {
    file: 'notices.html',
    title: 'Sources and licences: AI Terminal',
    description: 'Where AI Terminal content comes from and the licences of third-party software.',
    body: `
<h1>Sources and licences</h1>
${DATED}
<h2>Sources</h2>
<ul>
  <li><strong>SEC EDGAR:</strong> public company filings, and closing prices from the fails-to-deliver files, from the US Securities and Exchange Commission.</li>
  <li><strong>TradingView:</strong> price charts and quotes, shown in TradingView’s own frames.</li>
  <li><strong>Twelve Data:</strong> share prices in the list of companies, only for people who add their own key.</li>
  <li><strong>arXiv:</strong> paper details. Thank you to arXiv for use of its open access interoperability. arXiv does not endorse this project.</li>
  <li><strong>TechCrunch:</strong> headlines from its public feed, each linked to the original article.</li>
  <li><strong>OpenAI, Google DeepMind, Meta, NVIDIA and Mistral:</strong> post titles from their public feeds, each linked to the original.</li>
  <li><strong>Hacker News:</strong> discussion titles, through the search service run by Algolia.</li>
</ul>
<h2>Software</h2>
<p>Charts use <a href="https://www.tradingview.com/">TradingView</a> Lightweight Charts™ 5.4.0, copyright 2026 TradingView, Inc., under the <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache License 2.0</a>. The extension contains no other third-party software. It uses fonts already on your computer, and its icons were made for this project.</p>
<h2>Trademarks</h2>
<p>Company and product names are trademarks of their owners and are used only to identify them. Chrome is a trademark of Google LLC.</p>`,
  },
];
