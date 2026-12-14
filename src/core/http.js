import { SETTINGS } from '../../config/settings.js';

async function request(url, timeout = SETTINGS.fetchTimeout) {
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
