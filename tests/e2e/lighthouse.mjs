// Lighthouse accessibility and best-practices scores for each page of the store version,
// with every source mocked. Run after building: node tests/e2e/lighthouse.mjs
import lighthouse, { snapshot } from 'lighthouse';
import { launch, openTab, wait } from './harness.mjs';

const run = await launch();
const scores = {};
try {
  for (const name of ['Home', 'Learn AI', 'AI labs', 'Library', 'Settings']) {
    const page = await run.newTab();
    if (name !== 'Home') { await openTab(page, name); await wait(500); }
    // The address never changes, so Home is loaded fresh and the other pages are read as they are.
    const flags = { onlyCategories: ['accessibility', 'best-practices'], disableStorageReset: true, formFactor: 'desktop', screenEmulation: { disabled: true } };
    const result = name === 'Home' ? await lighthouse(page.url(), flags, undefined, page) : await snapshot(page, { flags });
    scores[name] = { title: await page.$eval('#page h2, #page h1', (e) => e.textContent).catch(() => '') };
    const { categories, audits } = result.lhr;
    Object.assign(scores[name], Object.fromEntries(Object.entries(categories).map(([k, c]) => [k, Math.round(c.score * 100)])));
    const failing = Object.values(audits).filter((a) => a.score !== null && a.score < 1 && a.scoreDisplayMode !== 'informative' && a.scoreDisplayMode !== 'notApplicable' && a.scoreDisplayMode !== 'manual');
    if (failing.length) scores[name].failing = failing.map((a) => `${a.id}: ${a.title}`);
    await page.close();
  }
} finally {
  await run.close();
}
console.log(JSON.stringify(scores, null, 1));
// The release bar is 100 in both.
if (Object.values(scores).some((s) => s.accessibility < 100 || s['best-practices'] < 100)) process.exitCode = 1;
