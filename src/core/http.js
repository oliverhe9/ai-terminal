import { SETTINGS } from '../../config/settings.js';

// The SEC allows about 10 requests a second and blocks visitors who go over. All open tabs
// share this gate, so requests leave one at a time with a pause between them.
const isSec = (url) => new URL(url).hostname.endsWith('sec.gov');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const takeTurn = async () => globalThis.navigator?.locks?.request('ai-terminal:sec-turn', () => wait(SETTINGS.secSpacing));

// Google answers background requests by blocking the reader's whole network, Google Search
// included. Nothing here may contact it. DeepMind's blog has its own address and is fine.
const isGoogle = (url) => /(^|\.)(google|googleapis|googleusercontent|gstatic|youtube)\.[a-z.]+$/i.test(new URL(url).hostname);

// A site that says it is getting too many requests is left alone for a while, in every tab.
const PAUSE = 30 * 60_000;
const pauses = new Map(); // used by scripts, which have no window
const inPage = typeof window !== 'undefined';
const pausedUntil = (host) => Number(inPage ? localStorage.getItem(`pause:${host}`) : pauses.get(host)) || 0;
function pause(host, res) {
  const asked = Number(res.headers.get('retry-after')) * 1000 || 0;
  const until = Date.now() + Math.min(Math.max(PAUSE, asked), 24 * 3_600_000);
  if (inPage) localStorage.setItem(`pause:${host}`, until); else pauses.set(host, until);
}

async function request(url, timeout) {
  if (isGoogle(url)) throw new Error('Requests to Google are not allowed');
  if (!isSec(url)) return send(url, timeout);
  for (const pause of [1_500, 4_000, null]) {
    await takeTurn();
    try {
      return await send(url, timeout);
    } catch (err) {
      // Retry only what may pass a moment later: not a refusal, and not a missing connection.
      if (pause === null || /HTTP 4\d\d|Waiting before/.test(err.message) || (typeof navigator !== 'undefined' && navigator.onLine === false)) throw err;
      await wait(pause);
    }
  }
}

async function send(url, timeout = SETTINGS.fetchTimeout) {
  const { hostname } = new URL(url);
  if (Date.now() < pausedUntil(hostname)) throw new Error(`Waiting before asking ${hostname} again`);
  // Cookies are never sent, so feeds cannot tie requests to a signed-in account.
  const res = await fetch(url, {
    credentials: 'omit',
    cache: 'no-cache',
    signal: AbortSignal.timeout(timeout),
  });
  if (isGoogle(res.url || url)) throw new Error('Requests to Google are not allowed');
  if (res.status === 429) pause(hostname, res);
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${hostname}`);
  return res;
}

// A source that sends far more than any feed or filing should is refused rather than parsed.
// The SEC's company facts for the largest filers run to about 30 MB.
const MAX_BYTES = 60 * 1024 * 1024;
async function body(res) {
  if (Number(res.headers.get('content-length')) > MAX_BYTES) throw new Error(`Response too large: ${res.url}`);
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error(`Response too large: ${res.url}`);
  return text;
}
export const getText = async (url, timeout) => body(await request(url, timeout));
export const getJSON = async (url, timeout) => JSON.parse(await body(await request(url, timeout)));
export const getBytes = async (url, timeout) => new Uint8Array(await (await request(url, timeout)).arrayBuffer());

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
