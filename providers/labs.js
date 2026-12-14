import { LAB_FEEDS } from '../config/sources.js';
import { LABS } from '../config/companies.js';
import { pooled } from '../src/core/http.js';
import { dedupe } from '../src/lib/dedupe.js';
import { readFeeds } from './feeds.js';
import { searchNews } from './google-news.js';

/** Posts from the official lab blogs: { feeds: { id: items }, failed }. */
export const fetchLabPosts = (prev) => readFeeds(LAB_FEEDS, prev);

const relevant = (lab, title) => lab.match.test(title) && !lab.exclude?.test(title);

/** Recent headlines that name the lab, newest first. */
export async function fetchLabNews(lab) {
  const items = await searchNews(lab.query, lab.days);
  return dedupe(items.filter((i) => relevant(lab, i.title))).slice(0, 40);
}

/** The latest headlines for every lab: { labs: { id: items }, failed }. */
export async function fetchLabHeadlines(prev) {
  const results = await pooled(LABS, 3, fetchLabNews);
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
