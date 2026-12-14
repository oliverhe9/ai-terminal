import { SETTINGS } from '../../config/settings.js';

// The SEC allows about 10 requests a second and blocks visitors who go over. All open tabs
// share this gate, so requests leave one at a time with a pause between them.
const isSec = (url) => new URL(url).hostname.endsWith('sec.gov');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const takeTurn = async () => globalThis.navigator?.locks?.request('ai-terminal:sec-turn', () => wait(SETTINGS.secSpacing));

async function request(url, timeout) {
  if (!isSec(url)) return send(url, timeout);
  for (const pause of [1_500, 4_000, null]) {
    await takeTurn();
    try {
      return await send(url, timeout);
    } catch (err) {
      if (pause === null || /HTTP 40[04]/.test(err.message)) throw err;
      await wait(pause);
    }
  }
}

async function send(url, timeout = SETTINGS.fetchTimeout) {
  // Cookies are never sent, so feeds cannot tie requests to a signed-in account.
  const res = await fetch(url, {
    credentials: 'omit',
    cache: 'no-cache',
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
  return res;
}

export const getText = async (url, timeout) => (await request(url, timeout)).text();
export const getJSON = async (url, timeout) => (await request(url, timeout)).json();

/** Runs `fn` over `items` a few at a time. Resolves like Promise.allSettled. */
export async function pooled(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = { status: 'fulfilled', value: await fn(items[i]) };
      } catch (reason) {
        results[i] = { status: 'rejected', reason };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
