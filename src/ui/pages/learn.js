// The curriculum: choose a lesson on the left, read it in the middle, work through it on the right.
import { EDITION } from '../../../config/edition.js';
import { answersFor, doneLessons, finish, picksFor, saveAnswer, streak } from '../../core/progress.js';
import { loadLessons } from '../../core/written.js';
import { extLink, h } from '../../lib/dom.js';
import { shortDate } from '../../lib/explain.js';
import { recentHeadlines } from '../desk.js';
import { aiNote, createBlock } from '../parts.js';
import { go } from '../router.js';

const fmt = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 4 });

/** One exercise. Answers are kept, so a lesson can be finished later. */
function task(lesson, t, i) {
  const saved = answersFor(lesson.id)[i];
  const feedback = h('div', { class: 'feedback', role: 'status' });
  const tell = (right, ...children) => {
    feedback.replaceChildren(...(right === null ? [] : [h('b', { class: right ? 'up' : 'down' }, right ? 'Correct.' : 'Not quite.')]), ...children);
  };
  let answer;
  if (t.type === 'number') {
    const input = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': `Your answer to exercise ${i + 1}, in ${t.unit}`, autocomplete: 'off' });
    input.value = saved ?? '';
    const check = () => {
      const given = parseFloat(input.value.replace(/[$,%\s]/g, '').replace('−', '-'));
      if (!Number.isFinite(given)) { tell(null, 'Enter a number first.'); return; }
      saveAnswer(lesson.id, i, input.value);
      const right = Math.abs(given - t.answer) <= Math.abs(t.answer) * t.tolerance / 100 + 1e-9;
      tell(right, right ? t.how : `It is ${fmt(t.answer)} ${t.unit}. ${t.how}`);
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    answer = h('div', {}, input, ` ${t.unit}`, h('button', { class: 'go alt', type: 'button', onclick: check }, 'Check'));
    if (saved) check();
  } else if (t.type === 'pick') {
    const buttons = t.options.map((o, n) => h('button', { class: 'option', type: 'button', onclick: () => choose(n) }, o));
    const choose = (n) => {
      saveAnswer(lesson.id, i, n);
      buttons.forEach((b, k) => {
        b.className = `option${k === t.right ? ' right' : k === n ? ' wrong' : ''}`;
        b.replaceChildren(t.options[k], k === t.right ? h('b', { class: 'mark-word' }, ' Correct answer') : k === n ? h('b', { class: 'mark-word' }, ' Your answer') : '');
      });
      tell(n === t.right, t.why);
    };
    answer = h('div', {}, buttons);
    if (Number.isInteger(saved)) choose(saved);
  } else {
    const box = h('textarea', { placeholder: 'Write your answer first, then compare.', 'aria-label': `Your answer to exercise ${i + 1}` });
    box.value = saved ?? '';
    box.addEventListener('input', () => saveAnswer(lesson.id, i, box.value));
    answer = h('div', {}, box, h('button', { class: 'go alt', type: 'button', onclick: () => tell(null, h('div', { class: 'model-answer' }, t.model)) }, 'Show a strong answer'));
  }
  return h('div', { class: 'task' }, h('div', { class: 'q' }, h('b', {}, String(i + 1)), h('span', {}, t.ask)), h('div', { class: 'a' }, answer, feedback));
}

/** Returns { el, close }. Without an id it opens the first of today's lessons. */
export async function learnPage({ id }) {
  const { LESSONS, EVENT, TRACKS, LEVELS } = await loadLessons();
  const headlines = recentHeadlines();
  const picks = picksFor(LESSONS, Object.keys(TRACKS), headlines.map((i) => i.title));
  const lesson = [...LESSONS, EVENT].find((l) => l && l.id === (id ?? EVENT?.id ?? picks[0])) ?? LESSONS[0];
  if (!lesson) return { el: h('p', { class: 'empty' }, 'The lessons could not be loaded.'), close() {} };
  const done = doneLessons();
  const kind = (l) => (l === EVENT ? `Current event, ${shortDate(l.date)}` : LEVELS[l.level]);

  const days = streak();
  const progress = () => `${LESSONS.filter((l) => done[l.id]).length} of ${LESSONS.length} done${days > 1 ? `, ${days} days in a row` : ''}`;
  const list = createBlock({ title: 'Lessons', note: progress() });
  const row = (l) => h('button', { type: 'button', 'data-lesson': l.id, 'aria-current': l === lesson ? 'true' : null, onclick: () => go({ page: 'learn', id: l.id }) },
    h('span', { class: `mark${done[l.id] ? ' done' : ''}`, 'aria-label': done[l.id] ? 'Done' : null, role: done[l.id] ? 'img' : null }), h('span', {}, l.title, h('small', {}, `${kind(l)}, ${l.minutes} min`)));
  const section = (title, items) => [h('h3', { class: 'sub group' }, title), h('div', { class: 'lesson-list' }, items.map(row))];
  list.draw(1, () => [...(EVENT ? section('In the news', [EVENT]) : []), ...section('Today', picks.map((p) => LESSONS.find((l) => l.id === p))),
    ...Object.entries(TRACKS).flatMap(([track, name]) => section(name, LESSONS.filter((l) => l.track === track).sort((a, b) => a.level - b.level)))]);

  const related = headlines.filter((i) => lesson.news?.test(i.title)).slice(0, 3);
  const reading = createBlock({ title: 'Read', note: `${kind(lesson)}, ${lesson.minutes} min with exercises` });
  reading.draw(1, () => h('article', { class: 'reading' }, aiNote(),
    h('div', { class: 'lesson-meta' }, TRACKS[lesson.track] ?? 'Current event'), h('h1', {}, lesson.title), h('p', { class: 'hook' }, lesson.hook),
    lesson.happened && [h('h2', { class: 'sub' }, 'What happened'), h('p', {}, lesson.happened), h('p', { class: 'quiet' }, 'Sources: ', lesson.links.flatMap((l, i) => [i > 0 && '; ', extLink(l.url, { class: 'inline-link' }, l.title)])), h('h2', { class: 'sub' }, 'The lesson')],
    lesson.read.map((p) => h('p', {}, p)),
    lesson.example && [h('h2', { class: 'sub' }, 'Worked example'), h('div', { class: 'example' }, h('b', {}, lesson.example.title), h('ol', {}, lesson.example.steps.map((s) => h('li', {}, s))))],
    lesson.deeper && [h('h2', { class: 'sub' }, 'Go deeper'), lesson.deeper.map((p) => h('p', {}, p))],
    lesson.wrong && [h('h2', { class: 'sub' }, 'What people get wrong'), h('p', {}, lesson.wrong)],
    h('h2', { class: 'sub' }, 'Vocabulary'), h('dl', { class: 'terms' }, lesson.terms.map(([t, d]) => h('div', {}, h('dt', {}, t), h('dd', {}, d)))),
    related.length > 0 && [h('h2', { class: 'sub' }, 'In the news now'), h('ul', { class: 'points' }, related.map((i) => h('li', {}, extLink(i.url, { class: 'inline-link' }, i.title), ` ${i.source}`)))],
    h('div', { class: 'callout' }, h('b', {}, EDITION.store ? 'Say it in a meeting' : 'Say it in the room'), lesson.say),
    h('div', { class: 'callout' }, h('b', {}, EDITION.store ? 'Where non-engineers help' : 'Your edge without code'), lesson.edge)));

  const left = () => lesson.tasks.filter((t, i) => answersFor(lesson.id)[i] == null || answersFor(lesson.id)[i] === '').length;
  const work = createBlock({ title: 'Exercises', note: done[lesson.id] ? 'Done' : `${left()} to do` });
  addEventListener('answer-saved', () => work.setNote(done[lesson.id] ? 'Done' : left() ? `${left()} to do` : 'All answered'));
  const next = LESSONS.find((l) => picks.includes(l.id) && l !== lesson && !done[l.id]) ?? LESSONS.find((l) => l !== lesson && !done[l.id]);
  const nextLink = () => (next ? h('button', { class: 'inline-link', type: 'button', onclick: () => go({ page: 'learn', id: next.id }) }, `Next: ${next.title}`) : 'That was the last one.');
  const complete = h('button', {
    class: 'go', type: 'button',
    onclick: () => {
      finish(lesson.id);
      dispatchEvent(new Event('lesson-done'));
      complete.replaceWith(h('p', {}, h('strong', { class: 'up' }, 'Done. '), nextLink()));
      done[lesson.id] = true;
      work.setNote('Done');
      list.setNote(progress());
      list.body.querySelectorAll(`[data-lesson="${CSS.escape(lesson.id)}"] .mark`).forEach((m) => { m.classList.add('done'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', 'Done'); });
    },
  }, 'Mark lesson done');
  const ending = done[lesson.id] ? h('p', {}, h('strong', { class: 'up' }, 'Already done. '), nextLink()) : complete;
  work.draw(1, () => [...lesson.tasks.map((t, i) => task(lesson, t, i)), h('div', { class: 'task' }, h('div', { class: 'a' }, ending))]);

  return { el: h('div', { class: 'grid lesson-page' }, list.el, reading.el, work.el), close() {} };
}
