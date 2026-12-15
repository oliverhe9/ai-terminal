// The briefing, company notes and lessons. A cloud task rewrites them daily and saves them to
// GitHub; the copies in data/ came with the extension and are used when GitHub has nothing newer.
import { SETTINGS } from '../config/settings.js';
import { getJSON } from '../src/core/http.js';
import { CONTENT, problems } from '../src/lib/content.js';

/** { daily, briefs, lessons, failed }. Keeps the last good copy of a file that fails. */
export async function fetchWritten(prev) {
  const out = { failed: [] };
  await Promise.all(CONTENT.map(async (name) => {
    try {
      const data = await getJSON(`${SETTINGS.contentUrl}${name}.json`);
      const bad = problems(name, data);
      if (!bad.length) { out[name] = data; return; }
      // A bad update is worth a warning. Being offline is not: the packaged copy is shown.
      console.warn(`[written content] ${name}: ${bad.slice(0, 3).join('; ')}`);
    } catch { /* offline or blocked */ }
    out.failed.push(name);
    if (prev?.[name]) out[name] = prev[name];
  }));
  if (out.failed.length === CONTENT.length) throw new Error('GitHub could not be read');
  return out;
}

export const readPackaged = (name) => getJSON(chrome.runtime.getURL(`data/${name}.json`));
