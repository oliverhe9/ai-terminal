// Loads the files in data/. They are rewritten by a scheduled task, so a bad edit must
// never take the page down: the part that needs it is left out instead.
const load = (name, get, fallback) => import(`../../data/${name}.js`).then(get).catch((err) => {
  console.error(`[data/${name}.js]`, err);
  return fallback;
});

export const loadBriefs = () => load('briefs', (m) => m.BRIEFS, {});
export const loadDaily = () => load('daily', (m) => m.DAILY, null);
export const loadLessons = () => load('lessons', (m) => m, { LESSONS: [], TRACKS: {}, LEVELS: {} });
