// Decides which articles are worth reading first. All the wording rules are in config/sources.js.
import { CLICKBAIT, EXPLAINER, MY_OUTLETS, ON_TOPIC, OUTLET_TRUST, TECHNICAL } from '../../config/sources.js';

const HOUR = 3_600_000;

export const trustOf = (outlet = '') => OUTLET_TRUST.find((t) => t.names.test(outlet.trim()))?.score ?? 0;
/** True for an outlet the reader can open. */
export const isMine = (outlet = '') => MY_OUTLETS.test(outlet.trim());
export const isClickbait = (title) => CLICKBAIT.test(title);

/**
 * Scores an article for a reader who is still learning. Higher is better.
 * Counts: how reliable the outlet is, how many outlets carried it, how recent it is,
 * and whether it explains things or assumes technical knowledge.
 */
export function readScore(item, now = Date.now(), halfLifeHours = 18) {
  const trust = item.category === 'lab' ? 1 : trustOf(item.source);
  let score = trust * 2 + Math.min(item.also?.length ?? 0, 4) * 1.5;
  if (EXPLAINER.test(item.title)) score += 2;
  if (TECHNICAL.test(item.title)) score -= 4;
  if (item.summary) score += 0.5;
  score += Math.min(new Set(item.title.toLowerCase().match(ON_TOPIC)).size, 3) * 1.2;
  // Lab posts only lead when they announce something.
  if (item.category === 'lab' && !/^(introducing|announcing|meet)\b/i.test(item.title)) score -= 4;
  const age = Math.max(0, now - item.ts) / HOUR;
  return score - age / halfLifeHours * 3;
}

const MINE = 1.5; // a light nudge: enough to settle a close call, not to push out bigger news

/** Best first, with at most `perOutlet` from one outlet near the top. */
export function rankStories(items, { now = Date.now(), perOutlet = 4 } = {}) {
  const ranked = items.filter((i) => !isClickbait(i.title) && i.title.search(ON_TOPIC) >= 0).map((i) => ({ i, s: readScore(i, now) + (isMine(i.source) ? MINE : 0) })).sort((a, b) => b.s - a.s);
  const count = new Map();
  const first = [];
  const later = [];
  for (const { i } of ranked) {
    const n = (count.get(i.source) ?? 0) + 1;
    count.set(i.source, n);
    (n <= perOutlet ? first : later).push(i);
  }
  return [...first, ...later];
}

const UP = /\b(jump|surge|soar|rall|rise|rose|climb|gain|record|beat|top|boost|higher|up)\w*/i;
const DOWN = /\b(fall|fell|drop|slid|slide|sink|sank|tumbl|plung|slump|lower|miss|cut|warn|fear|sell-?off|down|weigh|hit|probe|delay)\w*/i;
const RESULTS = /\b(earnings|forecast|guidance|outlook|revenue|sales|profit|results|estimates|upgrade|downgrade)\w*/i;
const MONEY = /\b(shares?|stocks?|earnings|forecast|guidance|outlook|revenue|sales|profit|results|deal|investors?|market)\b/i;

/** The articles most likely to explain a price move, best first. */
export function explainMove(news, pct, { now = Date.now(), maxAgeDays = 4 } = {}) {
  return news
    .filter((i) => now - i.ts < maxAgeDays * 24 * HOUR && trustOf(i.source) > 0 && (RESULTS.test(i.title) || (pct > 0 ? UP : DOWN).test(i.title)))
    .map((i) => {
      let s = readScore(i, now, 36) + (MONEY.test(i.title) ? 3 : 0);
      if ((pct > 0 ? UP : DOWN).test(i.title)) s += 2.5;
      if (isMine(i.source)) s += MINE;
      if ((pct > 0 ? DOWN : UP).test(i.title) && !(pct > 0 ? UP : DOWN).test(i.title)) s -= 2;
      return { i, s };
    })
    .sort((a, b) => b.s - a.s)
    .map((x) => x.i);
}
