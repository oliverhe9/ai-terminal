// Runs the built store version in the installed Chrome, with a throwaway profile and every
// outside request answered by mocks.mjs. Chrome itself cannot reach the network here.
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';
import { respond } from './mocks.mjs';

export const EXTENSION = resolve(import.meta.dirname, '../..', process.env.STORE_OUT ?? 'dist/store');
export const SHOTS = resolve(import.meta.dirname, '../../dist/shots');
const CHROME = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Opens Chrome with the extension. `mode` (see mocks.mjs) can be changed at any time, or per host through `modes`. */
export async function launch({ mode = 'ok', width = 1440, height = 800, timezone, live = false } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'ai-terminal-'));
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: !live, // live runs open a visible window, at the owner's request: the SEC refuses headless Chrome
    pipe: true, userDataDir: profile, enableExtensions: true, defaultViewport: { width, height },
    // Live runs (for store screenshots) reach the real sources, but never Google.
    args: ['--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-component-update', '--disable-default-apps',
      live ? '--host-resolver-rules=' + ['google.com', '*.google.com', 'google.ca', '*.google.ca', '*.googleapis.com', '*.gstatic.com', '*.googleusercontent.com', '*.youtube.com'].map((h) => `MAP ${h} ~NOTFOUND`).join(', ') : '--host-resolver-rules=MAP * ~NOTFOUND'],
  });
  const run = { browser, mode, modes: {}, requests: [], problems: [], searches: [] };
  const installed = await browser.installExtension(EXTENSION);
  run.extensionId = installed?.id ?? installed;
  // The extension opens a tab of its own when installed. It is not watched, so close it.
  run.welcomeTab = await browser.waitForTarget((t) => /newtab/.test(t.url()), { timeout: 5_000 }).then((t) => t.page(), () => null);
  await run.welcomeTab?.close();

  /** Watches a page: answers its requests, and collects console problems and errors. */
  run.watch = async (page) => {
    if (page.watched) return page;
    page.watched = true;
    if (timezone) await page.emulateTimezone(timezone);
    page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) run.problems.push(`${m.type()}: ${m.text()} ${m.location()?.url ?? ''}`); });
    page.on('pageerror', (e) => run.problems.push(`exception: ${e.message}`));
    if (live) return page;
    await page.setRequestInterception(true);
    page.on('request', async (req) => {
      const url = req.url();
      if (!/^https?:/.test(url)) { req.continue().catch(() => {}); return; }
      run.requests.push(url);
      const answer = respond(url, run.modes[new URL(url).hostname] ?? run.mode);
      if (answer === null) run.problems.push(`unexpected request: ${url}`);
      if (answer === 'hang') return;
      if (!answer || answer === 'fail') req.abort('internetdisconnected').catch(() => {});
      else req.respond({ status: answer.status, contentType: answer.type, body: answer.body, headers: { 'access-control-allow-origin': '*' } }).catch(() => {});
    });
    return page;
  };
  /** A new tab, as the reader would open it. */
  run.newTab = async () => {
    const page = await run.watch(await browser.newPage());
    await page.goto(`chrome-extension://${run.extensionId}/newtab.html`);
    await page.waitForSelector('#page .panel', { timeout: 10_000 });
    return page;
  };
  run.close = async () => {
    await browser.close().catch(() => {});
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  return run;
}

/** Presses the first visible element that matches and, if given, whose text starts with `text`. */
export async function press(page, selector, text = '') {
  const found = await page.evaluate((sel, t) => {
    const el = [...document.querySelectorAll(sel)].find((x) => x.offsetParent && x.textContent.trim().startsWith(t));
    el?.click();
    return Boolean(el);
  }, selector, text);
  if (!found) throw new Error(`Nothing to press: ${selector} "${text}"`);
  await wait(150);
}
export const openTab = (page, name) => press(page, '#tabs button', name);
export const openCompany = (page, ticker) => press(page, `.side [data-ticker="${ticker}"]`);
export const textOf = (page, selector) => page.$eval(selector, (el) => el.innerText).catch(() => '');
/** Waits until fn(page) is truthy, and fails with `what` if it never is. */
export async function until(page, fn, what, timeout = 10_000, ...args) {
  await page.waitForFunction(fn, { timeout, polling: 100 }, ...args).catch(() => { throw new Error(`Timed out: ${what}`); });
}
export async function shot(page, name) {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: join(SHOTS, `${name}.png`) });
}
