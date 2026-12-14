import { LAB_FEEDS } from '../config/sources.js';
import { LABS } from '../config/companies.js';
import { dedupe } from '../src/lib/dedupe.js';
import { readFeeds } from './feeds.js';

/** Posts from the official lab blogs: { feeds: { id: items }, failed }. */
export const fetchLabPosts = (prev) => readFeeds(LAB_FEEDS, prev);

const relevant = (lab, i) => lab.match.test(i.title) && !lab.exclude?.test(i.title);

/** Headlines that name the lab, newest first, picked from `loaded`. Nothing is requested. */
export const fetchLabNews = (lab, loaded, prev = []) => {
  const seen = new Set();
  const items = [...loaded, ...prev].filter((i) => relevant(lab, i) && !seen.has(i.url) && seen.add(i.url));
  return dedupe(items.sort((x, y) => y.ts - x.ts)).slice(0, 40);
};

/** The latest headlines for every lab: { labs: { id: items }, failed }. Old ones stay until replaced. */
export async function fetchLabHeadlines(prev, loaded) {
  const labs = {};
  for (const lab of LABS) {
    const items = fetchLabNews(lab, loaded, prev?.labs?.[lab.id]);
    if (items.length) labs[lab.id] = items.slice(0, 5);
  }
  return { labs, failed: [] };
}
