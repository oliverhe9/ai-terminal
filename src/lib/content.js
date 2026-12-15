// Checks the written content in data/. The extension runs this on every copy it loads, from
// GitHub or from disk, so a bad update is ignored instead of shown. The tests run it too.
import { safeUrl } from './text.js';

const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isDate = (v) => isText(v) && Number.isFinite(Date.parse(v));
const isList = (v, min = 1) => Array.isArray(v) && v.length >= min;
const texts = (v, min) => isList(v, min) && v.every(isText);
const links = (v) => Array.isArray(v) && v.every((l) => isText(l?.title) && safeUrl(l.url));

function daily({ items, move, lesson }) {
  const out = [];
  if (lesson !== undefined) {
    out.push(...lessonBody(lesson));
    if (!isDate(lesson.date) || !isText(lesson.happened) || !isList(lesson.links) || !links(lesson.links)) out.push('lesson needs date, happened and links');
  }
  if (!isText(move)) out.push('move is missing');
  if (!isList(items, 3) || items.length > 6) out.push('needs 3 to 6 items');
  for (const i of items ?? []) {
    if (![i.headline, i.what, i.why].every(isText) || !isList(i.links) || !links(i.links)) out.push(`incomplete item: ${i.headline}`);
  }
  return out;
}

function brief(id, b) {
  const out = [];
  const need = (ok, what) => { if (!ok) out.push(`${id}: ${what}`); };
  for (const k of ['quarter', 'business']) need(isText(b[k]), k);
  need(isDate(b.covers) && isDate(b.written) && b.covers < b.written, 'covers must be before written');
  need(safeUrl(b.source), 'source');
  for (const k of ['summary', 'drivers', 'meaning', 'watch']) need(texts(b[k]), k);
  need(isList(b.changes) && b.changes.every((c) => [c.topic, c.before, c.now].every(isText)), 'changes');
  need(isList(b.related) && b.related.every((r) => isText(r.id) && isText(r.how) && r.id !== id), 'related');
  need((b.events ?? []).every((e) => isDate(e.date) && isText(e.what) && isText(e.source) && safeUrl(e.url)), 'events');
  const g = b.guidance ?? {};
  need(isText(g.note) || (isText(g.next?.period) && isText(g.next?.said)), 'guidance needs next or note');
  need((g.past ?? []).every((p) => [p.period, p.said, p.actual, p.why].every(isText)
    && ['beat', 'met', 'missed'].includes(p.result) && links(p.links ?? [])), 'guidance.past');
  return out;
}

const TASKS = {
  number: (t) => Number.isFinite(t.answer) && Number.isFinite(t.tolerance) && isText(t.unit) && isText(t.how),
  pick: (t) => texts(t.options, 2) && isText(t.options[t.right]) && isText(t.why),
  write: (t) => isText(t.model),
};
/** The parts that the curriculum and the current-event lesson share. */
/**
 * Patterns come from the internet and run on every headline, so a slow one would freeze every
 * tab. Refused: a repeated group, more than two open-ended repeats (each one multiplies the work
 * by the headline's length), and a counted repeat above 100.
 */
export function safePattern(p) {
  if (!isText(p) || p.length >= 300 || /\)[*+{]/.test(p)) return false;
  const plain = p.replace(/\\./g, 'x'); // escaped characters are literal
  const open = (plain.match(/[*+]|\{\d+,\}/g) ?? []).length;
  const counts = [...plain.matchAll(/\{(\d+)(?:,(\d+))?\}/g)].map((m) => Number(m[2] ?? m[1]));
  return open <= 2 && counts.every((n) => n <= 100);
}

function lessonBody(l) {
  const out = [];
  const need = (ok, what) => { if (!ok) out.push(`${l.id}: ${what}`); };
  need([l.id, l.title, l.hook, l.say, l.edge].every(isText) && l.minutes > 0, 'a field is empty');
  need(texts(l.read, 3), 'read');
  need(isList(l.terms, 3) && l.terms.every((t) => texts(t, 2)), 'terms');
  need(isList(l.tasks, 3) && l.tasks.every((t) => isText(t.ask) && Object.hasOwn(TASKS, t.type) && TASKS[t.type](t)), 'tasks');
  need(!l.example || (isText(l.example.title) && texts(l.example.steps, 2)), 'example');
  need(!l.deeper || texts(l.deeper), 'deeper');
  need(l.wrong === undefined || isText(l.wrong), 'wrong');
  try { need(safePattern(l.news) && new RegExp(l.news, 'i'), 'news'); } catch { need(false, 'news is not a valid pattern'); }
  return out;
}

function lessons({ tracks, levels, lessons: list }) {
  if (!tracks || !levels || !isList(list)) return ['tracks, levels or lessons missing'];
  const out = [];
  if (new Set(list.map((l) => l.id)).size !== list.length) out.push('two lessons share an id');
  for (const l of list) {
    if (!Object.hasOwn(tracks, l.track) || !isText(tracks[l.track]) || !Object.hasOwn(levels, l.level) || !isText(levels[l.level])) out.push(`${l.id}: track or level`);
    out.push(...lessonBody(l));
  }
  return out;
}

const CHECKS = {
  daily,
  briefs: ({ companies }) => (companies && Object.keys(companies).length ? Object.entries(companies).flatMap(([id, b]) => brief(id, b)) : ['no companies']),
  lessons,
};
export const CONTENT = Object.keys(CHECKS);

/** Problems with one file's data, as text. An empty list means it is safe to show. */
export function problems(name, data) {
  try {
    if (!isDate(data?.updated)) return ['updated is missing'];
    return CHECKS[name](data);
  } catch (err) {
    return [err.message];
  }
}

/** The copy written last. A copy with problems never wins. */
export function newest(name, copies) {
  return copies.filter((c) => c && !problems(name, c).length)
    .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated))[0] ?? null;
}
