import { EDITION } from '../config/edition.js';
import { LAB_FEEDS } from '../config/sources.js';
import { LABS } from '../config/companies.js';
import { pooled } from '../src/core/http.js';
import { dedupe } from '../src/lib/dedupe.js';
import { trustOf } from '../src/lib/rank.js';
import { readFeeds } from './feeds.js';
import { searchNews } from './google-news.js';

/** Posts from the official lab blogs: { feeds: { id: items }, failed }. */
export const fetchLabPosts = (prev) => readFeeds(LAB_FEEDS, prev);

const relevant = (lab, i) => lab.match.test(i.title) && !lab.exclude?.test(i.title);

/** Recent headlines that name the lab, newest first. `loaded` is used when there is no press search. */
export async function fetchLabNews(lab, loaded = []) {
  if (!EDITION.pressSearch) return dedupe(loaded.filter((i) => relevant(lab, i)).sort((x, y) => y.ts - x.ts)).slice(0, 40);
  let items = (await searchNews(lab.query, 60, { press: true })).filter((i) => relevant(lab, i) && trustOf(i.source) > 0);
  // Big outlets rarely cover the quieter labs.
  if (!items.length) items = (await searchNews(lab.query, 60)).filter((i) => relevant(lab, i));
  return dedupe(items.sort((x, y) => y.ts - x.ts)).slice(0, 40);
}

/** The latest headlines for every lab: { labs: { id: items }, failed }. */
export async function fetchLabHeadlines(prev, loaded) {
  const results = await pooled(LABS, 3, (lab) => fetchLabNews(lab, loaded));
  const out = { labs: {}, failed: [] };
  results.forEach((r, i) => {
    const { id, name } = LABS[i];
    // An empty result keeps the old headline rather than blanking the row.
    if (r.status === 'fulfilled' && r.value.length) out.labs[id] = r.value.slice(0, 5);
    else if (prev?.labs?.[id]) out.labs[id] = prev.labs[id];
    if (r.status === 'rejected') out.failed.push(name);
  });
  if (out.failed.length === LABS.length) throw results[0].reason;
  return out;
}
