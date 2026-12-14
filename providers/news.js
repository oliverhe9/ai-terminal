import { NEWS_FEEDS } from '../config/sources.js';
import { readFeeds } from './feeds.js';
import { searchNews } from './google-news.js';
import { dedupe } from '../src/lib/dedupe.js';

/** Industry news feeds: { feeds: { id: items }, failed }. */
export const fetchNews = (prev) => readFeeds(NEWS_FEEDS, prev);

/** Recent headlines for one watchlist company, newest first. */
export async function fetchCompanyNews(company) {
  const items = await searchNews(company.query ?? `"${company.name}" AI`, 14);
  return dedupe(items).slice(0, 40);
}
