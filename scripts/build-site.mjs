// Builds the website from site/ into dist/site/. The contact address is not kept in the project:
//   PowerShell:  $env:CONTACT_EMAIL="you@example.com"; node scripts/build-site.mjs
// Without it, the pages show a placeholder and must not be published.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { pages } from '../site/pages.mjs';

const ROOT = new URL('../', import.meta.url);
const OUT = new URL('dist/site/', ROOT);
const address = process.env.CONTACT_EMAIL?.trim();
if (address && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(address)) {
  console.error('CONTACT_EMAIL does not look like an email address.');
  process.exit(1);
}
const mail = address ? `<a href="mailto:${address}">${address}</a>` : '<strong>[CONFIRM: contact email]</strong>';

const layout = ({ title, description, body }) => `<!doctype html>
<html lang="en-CA">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
  <meta name="referrer" content="no-referrer">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="icon" href="icon.png">
  <link rel="stylesheet" href="style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header>
  <a class="name" href="index.html">AI Terminal</a>
  <nav aria-label="Main"><a href="support.html">Help and contact</a></nav>
</header>
<main id="main">
${body.trim()}
</main>
<footer>
  <nav aria-label="Legal"><ul>
    <li><a href="privacy.html">Privacy policy</a></li>
    <li><a href="terms.html">Terms of use</a></li>
    <li><a href="accessibility.html">Accessibility</a></li>
    <li><a href="notices.html">Sources and licences</a></li>
    <li><a href="support.html">Help and contact</a></li>
  </ul></nav>
  <p>AI Terminal is made by Oliver He in Ontario, Canada. Contact: ${mail}</p>
  <p>This site sets no cookies and uses no analytics.</p>
</footer>
</body>
</html>
`;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const list = pages(mail);
for (const page of list) writeFileSync(new URL(page.file, OUT), layout(page));
cpSync(new URL('site/style.css', ROOT), new URL('style.css', OUT));
cpSync(new URL('icons/icon48.png', ROOT), new URL('icon.png', OUT));
writeFileSync(new URL('.nojekyll', OUT), '');
const shot = new URL('store-assets/1-home.png', ROOT);
if (existsSync(shot)) cpSync(shot, new URL('screenshot.png', OUT));
console.log(`dist/site: ${list.length} pages${address ? '' : '\nNO CONTACT ADDRESS: set CONTACT_EMAIL before publishing.'}`);
