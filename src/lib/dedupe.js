// Groups the same story from different outlets by how many headline words they share.

import { isMine } from './rank.js';
import { firstOut } from './stamps.js';

const STOP = new Set(('a an the and or but of to in on for with from by at as is are was were be been it its this that these those '
  + 'has have had will would can could may might says said say how why what when who new now just more than into over after about '
  + 'up out not no you your we our they their he she his her ai').split(' '));

export function titleTokens(title) {
  const words = title.toLowerCase().replace(/[’']s\b/g, '').replace(/(\d)[.,](?=\d)/g, '$1').match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(words.filter((w) => !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w)));
}

export function similarity(a, b) {
  if (!a.size || !b.size) return { jaccard: 0, overlap: 0, shared: 0 };
  let shared = 0;
  for (const t of a) if (b.has(t)) shared += 1;
  return { shared, jaccard: shared / (a.size + b.size - shared), overlap: shared / Math.min(a.size, b.size) };
}

export function sameStory(a, b) {
  const s = similarity(a, b);
  return (s.shared >= 2 && s.jaccard >= 0.5) || (s.shared >= 4 && s.overlap >= 0.7);
}

const WINDOW = 72 * 3_600_000;
const isDirect = (item) => !item.url.includes('finance.yahoo.com');

/**
 * Takes items newest first. Returns one item per story with `also`, the list of
 * { source, url } for the other outlets, and `first`, when any of them first had it. The reader's own outlets lead,
 * then publisher links win over Yahoo's copies.
 */
export function dedupe(items) {
  const groups = [];
  for (const item of items) {
    const tokens = titleTokens(item.title);
    const group = groups.find((g) => Math.abs(g.ts - item.ts) <= WINDOW
      && (g.members.some((m) => m.url === item.url) || sameStory(g.tokens, tokens)));
    if (group) group.members.push(item);
    else groups.push({ tokens, ts: item.ts, members: [item] });
  }
  return groups.map(({ members }) => {
    const lead = members.find((m) => isMine(m.source)) ?? members.find(isDirect) ?? members[0];
    const also = [];
    for (const m of members) {
      if (m.source !== lead.source && !also.some((x) => x.source === m.source)) also.push({ source: m.source, url: m.url });
    }
    return { ...lead, also, first: firstOut(members) };
  }).sort((a, b) => b.ts - a.ts);
}
