// Takes the five store screenshots (1280x800) from the built store version, with live sources.
// Google is blocked. Run after `node scripts/build-store.mjs`; writes store/listing/screenshot-*.png.
import { launch, openCompany, openTab, press, until, wait } from '../tests/e2e/harness.mjs';

const OUT = new URL('../store/listing/', import.meta.url);
const file = (name) => decodeURIComponent(new URL(name, OUT).pathname).replace(/^\/([a-z]:)/i, '$1');
// node scripts/take-screenshots.mjs 3 4   takes only those numbers
const only = process.argv.slice(2).map(Number).filter(Boolean);
const run = await launch({ live: true, width: 1280, height: 800 });
try {
  const page = await run.newTab();
  // A reader who has closed the welcome note and follows three companies.
  await page.evaluate(() => localStorage.setItem('prefs', JSON.stringify({ welcomed: true, follow: ['NVDA', 'MSFT', 'ANT'] })));
  await page.reload();
  await until(page, () => !document.querySelector('#page .skeleton'), 'Home to load', 30_000);
  await wait(4000);
  if (!only.length || only.includes(1)) await page.screenshot({ path: file('screenshot-1-home.png') });

  await openTab(page, 'Learn AI');
  await press(page, '.lesson-list button');
  await wait(800);
  await page.evaluate(() => document.querySelectorAll('.task .option')[1]?.click());
  await wait(500);
  if (!only.length || only.includes(2)) await page.screenshot({ path: file('screenshot-2-lesson.png') });

  await openCompany(page, 'NVDA');
  await until(page, () => !document.querySelector('#page .skeleton:not([hidden] *)'), 'the company page', 40_000);
  await wait(6000);
  if (!only.length || only.includes(3)) await page.screenshot({ path: file('screenshot-3-company.png') });

  await openTab(page, 'Home');
  await press(page, '.news .tab', 'Filings');
  await press(page, '.news .pick button', 'Following');
  await wait(800);
  if (!only.length || only.includes(4)) await page.screenshot({ path: file('screenshot-4-filings.png') });

  await openTab(page, 'Settings');
  await wait(800);
  if (!only.length || only.includes(5)) await page.screenshot({ path: file('screenshot-5-settings.png') });
  console.log(`Saved ${only.length ? `screenshot ${only.join(', ')}` : 'five screenshots'} in store/listing/`);
} finally {
  await run.close();
}
