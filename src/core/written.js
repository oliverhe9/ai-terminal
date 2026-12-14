// The briefing, company notes and lessons: whichever copy is newer, GitHub's or the one in data/.
// If neither can be used, the part of the page that needs it is left out.
import { readPackaged } from '../../providers/written.js';
import { newest } from '../lib/content.js';
import { getState, subscribe } from './scheduler.js';

const packaged = {};
async function load(name) {
  packaged[name] ??= readPackaged(name).catch((err) => { console.error(`[data/${name}.json]`, err); return null; });
  return newest(name, [await packaged[name], getState('written').data?.[name]]);
}

export const loadBriefs = async () => (await load('briefs'))?.companies ?? {};
export const loadDaily = () => load('daily');
const ready = (l) => ({ ...l, news: new RegExp(l.news, 'i') });
/** The curriculum, and EVENT: the lesson on something that just happened, or null. */
export async function loadLessons() {
  const [d, today] = await Promise.all([load('lessons'), loadDaily()]);
  return {
    LESSONS: (d?.lessons ?? []).map(ready), EVENT: today?.lesson ? ready(today.lesson) : null, TRACKS: d?.tracks ?? {}, LEVELS: d?.levels ?? {},
  };
}
/** Calls fn now and whenever GitHub has been read again. */
export const onWritten = (fn) => subscribe('written', fn);
