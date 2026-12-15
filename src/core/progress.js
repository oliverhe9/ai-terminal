// Which lessons are done, the answers typed into them, and today's picks. Kept in localStorage.
const KEY = 'learning';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const save = (changes) => localStorage.setItem(KEY, JSON.stringify({ ...load(), ...changes }));

/** The local date as YYYY-MM-DD, so a new day starts at midnight where you are. */
export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export const doneLessons = () => load().done ?? {};
export const finish = (id) => save({ done: { ...doneLessons(), [id]: today() } });
export const answersFor = (id) => load().answers?.[id] ?? {};
export function saveAnswer(id, index, value) {
  const all = load().answers ?? {};
  save({ answers: { ...all, [id]: { ...all[id], [index]: value } } });
  globalThis.dispatchEvent?.(new Event('answer-saved'));
}

/** Days in a row with a finished lesson, ending today or yesterday. */
export function streak(done = doneLessons(), now = new Date()) {
  const days = new Set(Object.values(done));
  const at = new Date(now);
  if (!days.has(today(at))) at.setDate(at.getDate() - 1);
  let n = 0;
  while (days.has(today(at))) { n += 1; at.setDate(at.getDate() - 1); }
  return n;
}

/**
 * Three lessons for the day, one from each track, each from the easiest level not yet finished,
 * so a beginner starts with the foundations. They change daily and lean toward the news.
 */
export function choosePicks(lessons, tracks, done, headlines, dayNumber) {
  return tracks.flatMap((track) => {
    const all = lessons.filter((l) => l.track === track);
    const left = all.filter((l) => !done[l.id]);
    const open = left.length ? left : all;
    const level = Math.min(...open.map((l) => l.level));
    const pool = open.filter((l) => l.level === level);
    if (!pool.length) return [];
    const start = (dayNumber * 2) % pool.length;
    const few = [0, 1].map((i) => pool[(start + i) % pool.length]);
    const hits = (l) => headlines.filter((t) => l.news?.test(t)).length;
    return [hits(few[1]) > hits(few[0]) ? few[1].id : few[0].id];
  });
}
export function picksFor(lessons, tracks, headlines, now = new Date()) {
  const day = today(now);
  const saved = load().picks;
  if (saved?.day === day && saved.ids.every((id) => lessons.some((l) => l.id === id))) return saved.ids;
  // Once chosen they stay put until tomorrow.
  const ids = choosePicks(lessons, tracks, doneLessons(), headlines, Math.floor(Date.parse(day) / 86_400_000));
  if (headlines.length) save({ picks: { day, ids } });
  return ids;
}
