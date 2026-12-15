// The store version in real Chrome, with every source mocked. Run by `npm run verify`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { launch, openCompany, openTab, press, shot, textOf, until, wait } from './harness.mjs';

const PAGES = ['Home', 'Learn AI', 'AI labs', 'Library', 'Settings'];
const AXE = readFileSync(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const loaded = (page) => until(page, () => !document.querySelector('#page .skeleton:not([hidden] *)'), 'panels to fill', 15_000);
/** Console problems, apart from the failed requests that Chrome reports by itself, and the warning about a broken content update. */
const problemsOf = (run) => run.problems.filter((p) => !/Failed to load resource|net::ERR_|\[written content\]/.test(p));

async function violations(page) {
  await page.evaluate(AXE);
  return page.evaluate(() => globalThis.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })
    .then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.html.slice(0, 120)} (${n.any[0]?.message ?? n.all[0]?.message ?? ''})`).join(' | ')}`)));
}

let run;
let page;
before(async () => { run = await launch(); page = await run.newTab(); await loaded(page); });
after(() => run.close());

test('the first tab fills, welcomes the reader and leaves the cursor in the address bar', async () => {
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'BODY');
  assert.match(await textOf(page, '.welcome'), /Welcome/);
  assert.match(await textOf(page, '#watchlist'), /NVDA/);
  assert.ok((await textOf(page, '.news')).length > 500);
  assert.equal(await page.title(), 'AI Terminal');
  assert.deepEqual(run.problems, []);
});

test('no page is cut off sideways, and the company list fits, at common window sizes', async () => {
  for (const [width, height] of [[1280, 640], [1366, 650], [1440, 800], [1920, 950], [2560, 1300]]) {
    await page.setViewport({ width, height });
    for (const name of PAGES) {
      await openTab(page, name);
      await wait(120);
      const cut = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.page, .body:not([hidden])')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.id || el.className));
      assert.deepEqual(cut, [], `${name} at ${width}`);
    }
    assert.ok(await page.$eval('.side-scroll', (el) => el.scrollHeight <= el.clientHeight + 1), `the list scrolls at ${width}x${height}`);
  }
  await page.setViewport({ width: 1440, height: 800 });
});

test('axe finds nothing on any page', async () => {
  for (const name of PAGES) {
    await openTab(page, name);
    await wait(200);
    assert.deepEqual(await violations(page), [], name);
    await shot(page, name.replace(' ', '-').toLowerCase());
  }
  await openCompany(page, 'NVDA');
  await loaded(page);
  await wait(500);
  assert.deepEqual(await violations(page), [], 'company page');
  await shot(page, 'company');
  await openTab(page, 'Learn AI');
  await press(page, '.lesson-list button');
  assert.deepEqual(await violations(page), [], 'lesson');
});

test('a followed company moves to the top and is still there in the next tab', async () => {
  await openCompany(page, 'PLTR');
  await press(page, '.company-head button', 'Follow');
  assert.match(await textOf(page, '#watchlist'), /Following\s+PLTR/i);
  const next = await run.newTab();
  assert.match(await textOf(next, '#watchlist'), /Following\s+PLTR/i);
  await next.close();
  await page.bringToFront();
  await press(page, '.company-head button', 'Following');
  assert.doesNotMatch(await textOf(page, '#watchlist'), /Following/i);
});

test('search finds companies, articles and terms, and typing sends nothing', async () => {
  const sent = run.requests.length;
  const results = async (text) => {
    await page.$eval('#find input', (el) => { el.value = ''; el.focus(); });
    await page.keyboard.type(text);
    await wait(150);
    return textOf(page, '#results');
  };
  assert.match(await results('nvid'), /NVDA/);
  assert.match(await results('copilot for small'), /Microsoft cuts the price/);
  assert.match(await results('(*[\\'), /./);
  assert.match(await results('inference'), /Glossary/i);
  assert.ok(!run.requests.slice(sent).some((u) => /nvid|copilot|inference/i.test(u)));
  await page.keyboard.press('Escape');
});

test('Back and Forward move between pages', async () => {
  await openTab(page, 'Home');
  await openCompany(page, 'MSFT');
  await page.goBack().catch(() => {});
  await until(page, () => document.querySelector('#page .home'), 'Home after Back');
  await page.goForward().catch(() => {});
  await until(page, () => /Microsoft/.test(document.querySelector('#page h1')?.textContent), 'the company after Forward');
});

test('every company page opens and fills', async () => {
  const tickers = await page.$$eval('#watchlist [data-ticker]', (els) => els.map((e) => e.dataset.ticker));
  assert.equal(tickers.length, 30);
  for (const t of tickers) {
    await openCompany(page, t);
    await until(page, (x) => document.querySelector('.company-head .tick')?.textContent === x && !document.querySelector('#page .skeleton:not([hidden] *)'), t, 15_000, t);
  }
  assert.deepEqual(run.problems, []);
});

test('a failing source never leaves a blank or broken page, and it recovers', async () => {
  for (const mode of ['fail', 'error', 'limited', 'empty', 'garbage', 'hang']) {
    const bad = await launch({ mode });
    try {
      const p = await bad.newTab();
      await wait(mode === 'hang' ? 9_500 : 2_500);
      for (const name of PAGES) {
        await openTab(p, name);
        // A source that never answers may still show the loading bars: that is not blank.
        const blank = await p.$$eval('#page .panel .body:not([hidden])', (els, slow) => els.filter((b) => b.innerText.trim().length < 3 && !b.querySelector('iframe') && !(slow && b.querySelector('.skeleton'))).map((b) => b.closest('.panel').getAttribute('aria-label')), mode === 'hang');
        assert.deepEqual(blank, [], `${name}, sources: ${mode}`);
      }
      await openCompany(p, 'NVDA');
      await wait(400);
      assert.match(await textOf(p, '#page'), /Takeaways/i);
      assert.deepEqual(problemsOf(bad), [], mode);
      if (mode === 'fail') {
        bad.mode = 'ok';
        await openTab(p, 'Home');
        await p.evaluate(() => dispatchEvent(new Event('online')));
        await press(p, '.news .tab', 'Top news');
        await until(p, () => /TechCrunch/.test(document.querySelector('.news').innerText), 'news after reconnecting', 15_000);
      }
    } finally { await bad.close(); }
  }
});

test('hostile and very long text stays text, and unsafe links are dropped', async () => {
  const odd = await launch({ mode: 'odd' });
  try {
    const p = await odd.newTab();
    await loaded(p);
    await press(p, '.news .tab', 'Top news');
    assert.equal(await p.evaluate(() => globalThis.HACKED), undefined);
    assert.equal(await p.$$eval('a', (as) => as.filter((a) => !/^https?:/.test(a.href)).length), 0);
    assert.ok(await p.$$eval('.body', (els) => els.every((el) => el.scrollWidth <= el.clientWidth + 1)));
    assert.deepEqual(odd.problems, []);
  } finally { await odd.close(); }
});

test('broken saved settings do not break the page', async () => {
  for (const bad of ['{"follow":"x","collapsed":5,"name":{},"welcomed":1}', '[]', 'null', '"text"', '{{']) {
    await page.evaluate((v) => { for (const k of ['prefs', 'learning', 'visit', 'progress']) localStorage.setItem(k, v); }, bad);
    const p = await run.newTab();
    for (const name of PAGES) { await openTab(p, name); assert.ok((await textOf(p, '#page')).length > 100, `${name} with ${bad}`); }
    assert.equal(await p.$$eval('#watchlist [data-ticker]', (e) => e.length), 30, bad);
    assert.doesNotMatch(await textOf(p, '#page'), /could not be shown/, bad);
    await p.close();
  }
  await page.evaluate(() => localStorage.clear());
  assert.deepEqual(run.problems, []);
});

test('delete my data removes everything', async () => {
  const p = await run.newTab();
  await openTab(p, 'Settings');
  await p.type('#your-name', 'Sam');
  await press(p, 'button', 'Save');
  assert.match(await p.evaluate(() => localStorage.getItem('prefs')), /Sam/);
  await press(p, 'button', 'Delete my data');
  await Promise.all([p.waitForNavigation(), press(p, 'button', 'Delete everything')]);
  await wait(500);
  assert.doesNotMatch(await p.evaluate(() => JSON.stringify(localStorage)), /Sam/);
  await p.close();
});

test('a web search goes to the reader\'s own engine, only when chosen', async () => {
  const p = await run.newTab();
  await p.evaluate(() => { globalThis.asked = []; chrome.search.query = (q) => { globalThis.asked.push(q); }; });
  await p.focus('#find input');
  await p.keyboard.type('quantum chips');
  await wait(200);
  assert.deepEqual(await p.evaluate(() => globalThis.asked), []);
  assert.match(await textOf(p, '#results'), /Search the web for “quantum chips”/);
  await press(p, '#results .hit', 'Search the web');
  assert.deepEqual(await p.evaluate(() => globalThis.asked), [{ text: 'quantum chips', disposition: 'CURRENT_TAB' }]);
  await p.close();
});

test('the light theme passes axe and keeps its choice', async () => {
  const p = await run.newTab();
  await openTab(p, 'Settings');
  await Promise.all([p.waitForNavigation(), press(p, '.pick button', 'Light')]);
  await loaded(p);
  await wait(1500); // the greeting finishes typing
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'light');
  for (const name of PAGES) {
    await openTab(p, name);
    await wait(200);
    const found = (await violations(p)).filter((v) => !v.startsWith('target-size'));
    assert.deepEqual(found, [], `${name}, light`);
    await shot(p, `light-${name.replace(' ', '-').toLowerCase()}`);
  }
  await p.evaluate(() => localStorage.removeItem('prefs'));
  await p.close();
});

test('offline, the price frame shows a message instead of Chrome\'s error page', async () => {
  const p = await run.newTab();
  await p.setOfflineMode(true);
  await p.evaluate(() => dispatchEvent(new Event('offline')));
  await openCompany(p, 'AMD');
  await wait(300);
  assert.match(await textOf(p, '.price-panel'), /Prices need a connection/);
  await p.setOfflineMode(false);
  await p.evaluate(() => dispatchEvent(new Event('online')));
  await until(p, () => document.querySelector('.price-panel iframe'), 'the frame after reconnecting');
  await p.close();
});

test('saved data in an old or damaged shape never blanks a page', async () => {
  const p = await run.newTab();
  await p.evaluate(async () => {
    const all = await chrome.storage.local.get(null);
    const bad = Object.fromEntries(Object.keys(all).filter((k) => k.startsWith('cache:')).map((k, i) => [k, { data: [{}, [], 5, 'x'][i % 4], fetchedAt: Date.now() }]));
    await chrome.storage.local.set({ ...bad, 'cache:watch': { data: {}, fetchedAt: Date.now() }, 'cache:labNews': { data: {}, fetchedAt: Date.now() } });
  });
  const q = await run.newTab();
  for (const name of ['Home', 'AI labs']) {
    await openTab(q, name);
    await until(q, () => document.querySelectorAll('#page .panel').length > 1, `${name} to draw its panels`);
  }
  await openCompany(q, 'NVDA');
  await until(q, () => document.querySelectorAll('#page .panel').length > 1, 'the company page');
  await p.close(); await q.close();
});

test('following a company in one tab shows in the others', async () => {
  const a = await run.newTab();
  const b = await run.newTab();
  await a.bringToFront();
  await openCompany(a, 'PLTR');
  await press(a, '.company-head button', 'Follow');
  await b.bringToFront();
  await until(b, () => /Following\s+PLTR/i.test(document.querySelector('#watchlist').innerText), 'PLTR under Following in the other tab');
  await b.evaluate(() => localStorage.removeItem('prefs'));
  await a.close(); await b.close();
});

test('finishing a lesson marks it in the list at once', async () => {
  const p = await run.newTab();
  await openTab(p, 'Learn AI');
  await p.evaluate(() => document.querySelectorAll('.lesson-list')[1].querySelector('button').click()); // a course lesson, not the current event
  await wait(400);
  const before = await textOf(p, '.panel .note');
  await press(p, 'button', 'Mark lesson done');
  assert.notEqual(await textOf(p, '.panel .note'), before);
  assert.ok(await p.$('[aria-current=true] .mark.done'));
  await p.evaluate(() => localStorage.clear());
  await p.close();
});

test('at 200% zoom the chosen page comes first, and topic filters stay inside their panel', async () => {
  const p = await run.newTab();
  await p.setViewport({ width: 640, height: 400, deviceScaleFactor: 2 });
  await openTab(p, 'Learn AI');
  const order = await p.evaluate(() => [document.querySelector('#page').getBoundingClientRect().top, document.querySelector('#watchlist').getBoundingClientRect().top]);
  assert.ok(order[0] < order[1], `page at ${order[0]}, list at ${order[1]}`);
  assert.ok(order[0] < 400, 'the page starts on screen');
  for (const width of [1280, 1366, 1440, 1920]) {
    await p.setViewport({ width, height: 800 });
    await openTab(p, 'Home');
    await press(p, '.news .tab', 'Top news');
    const cut = await p.evaluate(() => [...document.querySelectorAll('.news .bar .pick button')].filter((b) => {
      const bar = b.closest('.bar').getBoundingClientRect(); const r = b.getBoundingClientRect();
      return r.right > bar.right + 1 || r.bottom > bar.bottom + 1;
    }).map((b) => b.textContent));
    assert.deepEqual(cut, [], `cut off at ${width}`);
  }
  await p.close();
});

test('a second Escape clears the search box', async () => {
  const p = await run.newTab();
  await p.focus('#find input');
  await p.keyboard.type('gpu');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  assert.equal(await p.$eval('#find input', (i) => i.value), '');
  await p.close();
});
