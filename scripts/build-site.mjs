// Builds the website from site/ into dist/site/. The contact address is not kept in the project:
//   PowerShell:  $env:CONTACT_EMAIL="you@example.com"; node scripts/build-site.mjs
// Without it, the pages show a placeholder and must not be published.
//
// The site lives at oliverhe.com/ai-terminal/, inside the owner's website project. To put it there:
//   node scripts/build-site.mjs --to "../Personal Website/public/ai-terminal"
// Without an address, that copies only the front page, with no links to the pages that need one.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SETTINGS } from '../config/settings.js';
import { pages } from '../site/pages.mjs';

const ROOT = new URL('../', import.meta.url);
const to = process.argv.includes('--to') ? process.argv[process.argv.indexOf('--to') + 1] : null;
if (to !== null && !/[\\/]ai-terminal[\\/]?$/.test(to ?? '')) {
  console.error('--to needs a folder named ai-terminal. Everything in it is replaced.');
  process.exit(1);
}
const OUT = to ? pathToFileURL(`${resolve(to)}/`) : new URL('dist/site/', ROOT);
const address = process.env.CONTACT_EMAIL?.trim();
if (address && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(address)) {
  console.error('CONTACT_EMAIL does not look like an email address.');
  process.exit(1);
}
const mail = address ? `<a href="mailto:${address}">${address}</a>` : '<strong>[CONFIRM: contact email]</strong>';

const frontOnly = Boolean(to) && !address;

const layout = ({ file, title, description, body }) => `<!doctype html>
<html lang="en-CA">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
  <meta name="referrer" content="no-referrer">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${SETTINGS.siteUrl}${file === 'index.html' ? '' : file}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${new URL('/og.png', SETTINGS.siteUrl)}">
  <link rel="icon" href="icon.png">
  <link rel="stylesheet" href="style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header>
  <a class="name" href="./">AI Terminal</a>
  <nav aria-label="Main">${frontOnly ? '<a href="/work/">Work by Oliver He</a>' : '<a href="support.html">Help and contact</a>'}</nav>
</header>
<main id="main">
${body.trim()}
</main>
<footer>
${frontOnly ? '  <p>AI Terminal is made by Oliver He in Ontario, Canada.</p>' : `  <nav aria-label="Legal"><ul>
    <li><a href="privacy.html">Privacy policy</a></li>
    <li><a href="terms.html">Terms of use</a></li>
    <li><a href="accessibility.html">Accessibility</a></li>
    <li><a href="notices.html">Sources and licences</a></li>
    <li><a href="support.html">Help and contact</a></li>
  </ul></nav>
  <p>AI Terminal is made by Oliver He in Ontario, Canada. Contact: ${mail}</p>`}
  <p>This site sets no cookies and uses no analytics.</p>
</footer>
</body>
</html>
`;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const list = pages(mail, { frontOnly }).filter((p) => !frontOnly || p.file === 'index.html');
for (const page of list) writeFileSync(new URL(page.file, OUT), layout(page));
cpSync(new URL('site/style.css', ROOT), new URL('style.css', OUT));
cpSync(new URL('icons/icon48.png', ROOT), new URL('icon.png', OUT));
const shot = new URL('store-assets/1-home.png', ROOT);
if (existsSync(shot)) cpSync(shot, new URL('screenshot.png', OUT));
console.log(`${to ?? 'dist/site'}: ${list.length} page${list.length === 1 ? '' : 's'}${address ? '' : '\nNO CONTACT ADDRESS: set CONTACT_EMAIL before publishing.'}`);
