// The AI desk on the home page: today's three lessons, and the AI terms in today's headlines.
import { EDITION } from '../../config/edition.js';
import { GLOSSARY } from '../../config/glossary.js';
import { mergeFeeds } from '../../providers/feeds.js';
import { doneLessons, picksFor, streak } from '../core/progress.js';
import { getState, subscribe } from '../core/scheduler.js';
import { loadLessons, onWritten } from '../core/written.js';
import { extLink, h } from '../lib/dom.js';
import { shortDate } from '../lib/explain.js';
import { isMine } from '../lib/rank.js';
import { aiNote, createBlock } from './parts.js';
import { go } from './router.js';

const openLesson = (id) => go({ page: 'learn', id });
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EVERYDAY = new Set(['Attention', 'Training', 'Transformer']); // ordinary words in headlines, so only their longer forms count
const AI_TERMS = GLOSSARY.filter((g) => g.ai).map((g) => ({
  ...g, find: new RegExp(`(?<![\\w-])(${[...(EVERYDAY.has(g.term) ? [] : [g.term]), ...(g.also ?? [])].map(escape).join('|')})(?![\\w-])`, 'i'),
}));

/** The AI terms a piece of text uses, at most `count`. */
export const termsIn = (text, count = 2) => AI_TERMS.filter((t) => t.find.test(text)).slice(0, count);

/** Everything in the news feeds from the last five days: the reader's own outlets, then the rest, newest first. */
export function recentHeadlines() {
  const items = ['wire', 'news', 'labPosts'].flatMap((k) => (getState(k).data ? mergeFeeds(getState(k).data, 5) : []));
  return items.sort((a, b) => isMine(b.source) - isMine(a.source) || b.ts - a.ts);
}

/** AI terms used in recent headlines, rarest first, each with the newest headline that uses it. */
function decode(headlines, count = 5) {
  const used = new Set();
  return AI_TERMS.map((t) => ({ t, using: headlines.filter((i) => t.find.test(i.title)) }))
    .filter((x) => x.using.length).sort((a, b) => a.using.length - b.using.length)
    .flatMap(({ t, using }) => {
      const example = using.find((i) => !used.has(i.url));
      if (!example) return [];
      used.add(example.url);
      return [{ term: t.term, means: t.means, why: t.why, lesson: t.lesson, title: example.title, url: example.url, source: example.source }];
    }).slice(0, count);
}

export function deskPanel(currentBriefing) {
  const block = createBlock({
    title: 'Learn AI', area: 'desk',
    tools: h('button', { class: 'inline-link', type: 'button', onclick: () => go({ page: 'learn' }) }, 'All lessons'),
  });
  let LESSONS = [];
  let EVENT = null;
  let TRACKS = {};
  let LEVELS = {};
  let daily = null;
  function draw() {
    if (!LESSONS.length) return;
    const headlines = recentHeadlines();
    const done = doneLessons();
    const picks = picksFor(LESSONS, Object.keys(TRACKS), headlines.map((i) => i.title))
      .map((id) => LESSONS.find((l) => l.id === id))
      .map((l) => ({ id: l.id, done: Boolean(done[l.id]), news: headlines.find((i) => l.news?.test(i.title))?.title }));
    const days = streak();
    block.setNote(`${LESSONS.filter((l) => done[l.id]).length} of ${LESSONS.length} done${days > 1 ? `, ${days} days in a row` : ''}`);
    const event = EVENT && { id: EVENT.id, done: Boolean(done[EVENT.id]) };
    block.draw([picks, decode(headlines), daily?.move, event], ([chosen, words]) => [
      aiNote(),
      event && h('button', { class: `pickcard event${event.done ? ' done' : ''}`, type: 'button', 'data-lesson': EVENT.id, onclick: () => openLesson(EVENT.id) },
        h('div', { class: 'meta' }, h('b', {}, `Current event, ${shortDate(EVENT.date)}`), h('span', {}, `${EVENT.minutes} min`)),
        h('h3', {}, EVENT.title), h('p', {}, EVENT.hook)),
      ...chosen.map((p) => {
        const l = LESSONS.find((x) => x.id === p.id);
        return h('button', { class: `pickcard${p.done ? ' done' : ''}`, type: 'button', 'data-lesson': l.id, onclick: () => openLesson(l.id) },
          h('div', { class: 'meta' }, `${TRACKS[l.track]}, ${LEVELS[l.level].toLowerCase()}`, h('span', {}, `${l.minutes} min`)),
          h('h3', {}, l.title), h('p', {}, l.hook),
          p.news && h('p', { class: 'why' }, 'In the news: ', p.news));
      }),
      words.length > 0 && h('div', { class: 'pad' }, h('h3', { class: 'sub' }, 'Terms in recent headlines'),
        words.map((w) => h('details', { class: 'decode' },
          h('summary', {}, h('strong', {}, w.term), h('span', {}, w.means)),
          h('div', {}, w.why && h('p', {}, w.why), h('p', {}, 'Seen in: ', extLink(w.url, { class: 'inline-link' }, w.title), ` (${w.source})`),
            w.lesson && h('button', { class: 'inline-link', type: 'button', onclick: () => openLesson(w.lesson) }, 'Open the lesson'))))),
      daily?.move && h('div', { class: 'pad' }, h('h3', { class: 'sub' }, EDITION.store ? 'Try this today' : 'Add value without code'), h('p', { class: 'prose' }, daily.move)),
    ]);
  }
  onWritten(async () => {
    ([{ LESSONS, EVENT, TRACKS, LEVELS }, daily] = await Promise.all([loadLessons(), currentBriefing()]));
    draw();
  });
  for (const key of ['wire', 'news', 'labPosts']) subscribe(key, draw);
  addEventListener('lesson-done', draw);
  return block.el;
}
