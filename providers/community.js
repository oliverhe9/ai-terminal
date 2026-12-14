import { HACKER_NEWS as HN } from '../config/sources.js';
import { getJSON, pooled } from '../src/core/http.js';
import { plainText, safeUrl } from '../src/lib/text.js';

async function searchTitles(term) {
  const since = Math.floor(Date.now() / 1000) - HN.hours * 3600;
  const params = new URLSearchParams({
    query: term, tags: 'story', restrictSearchableAttributes: 'title', typoTolerance: 'false',
    numericFilters: `created_at_i>${since},points>=${HN.minPoints}`, hitsPerPage: '50',
  });
  return (await getJSON(`https://hn.algolia.com/api/v1/search?${params}`)).hits;
}

// The search also matches word beginnings ("AI" finds "Aircraft"), so check for whole words.
const whole = new RegExp(`(?<![\\p{L}\\p{N}])(?:${HN.terms.join('|')})(?!\\p{L})`, 'iu');

/** AI stories from the last day, most points first. */
export async function fetchDiscussions() {
  const results = await pooled(HN.terms, 4, searchTitles);
  const ok = results.filter((r) => r.status === 'fulfilled');
  if (!ok.length) throw results[0].reason;
  const byId = new Map();
  for (const hit of ok.flatMap((r) => r.value)) {
    if (!whole.test(hit.title)) continue;
    const discussion = `https://news.ycombinator.com/item?id=${hit.objectID}`;
    byId.set(hit.objectID, {
      title: plainText(hit.title), url: safeUrl(hit.url) ?? discussion, discussion,
      points: hit.points, comments: hit.num_comments ?? 0, ts: hit.created_at_i * 1000,
    });
  }
  return [...byId.values()].sort((a, b) => b.points - a.points).slice(0, HN.limit);
}
