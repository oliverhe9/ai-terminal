import { SETTINGS } from '../config/settings.js';
import { PAPER_FEEDS, PAPERS } from '../config/sources.js';
import { getJSON, getText, pooled } from '../src/core/http.js';
import { parseFeed } from '../src/lib/rss.js';
import { plainText, truncate } from '../src/lib/text.js';

/** The most recent day's papers, most upvoted first. */
async function huggingFace() {
  const list = await getJSON('https://huggingface.co/api/daily_papers?limit=50');
  const day = (p) => (p.paper?.submittedOnDailyAt ?? p.publishedAt ?? '').slice(0, 10);
  const latest = list.map(day).sort().at(-1);
  return list
    .filter((p) => day(p) === latest)
    .map((p) => ({
      title: plainText(p.title ?? p.paper.title),
      url: `https://huggingface.co/papers/${encodeURIComponent(p.paper.id)}`,
      summary: truncate(plainText(p.summary ?? p.paper.summary), 260),
      votes: p.paper.upvotes ?? 0,
      ts: Date.parse(latest),
      dateOnly: true,
      source: 'HF',
    }))
    .sort((a, b) => b.votes - a.votes)
    .slice(0, PAPERS.huggingFaceLimit);
}

const patterns = PAPERS.arxivKeywords.map((k) => new RegExp(`\\b${k}`, 'i'));
export const scorePaper = ({ title, summary }) =>
  patterns.reduce((n, p) => n + (p.test(title) ? 3 : 0) + (p.test(summary) ? 1 : 0), 0);

/** New submissions, ranked by the keywords in config. */
async function arxiv() {
  const q = PAPERS.arxivCategories.map((c) => `cat:${c}`).join('+OR+');
  const xml = await getText(`https://export.arxiv.org/api/query?search_query=${q}&sortBy=submittedDate&sortOrder=descending&max_results=${PAPERS.arxivFetch}`, SETTINGS.slowFetchTimeout);
  const items = parseFeed(xml);
  if (!items.length) throw new Error('arXiv returned no papers');
  return items
    .map((i) => ({ title: i.title.replace(/\$([^$]+)\$/g, '$1'), url: i.url.replace('http://', 'https://'), summary: i.summary, ts: i.ts, source: 'arXiv', score: scorePaper(i) }))
    .sort((a, b) => b.score - a.score || b.ts - a.ts)
    .slice(0, PAPERS.arxivLimit);
}

export const PAPER_SOURCES = [['hf', 'Hugging Face', huggingFace], ['arxiv', 'arXiv', arxiv]].filter(([id]) => PAPER_FEEDS.includes(id));

/** { hf: items, arxiv: items, failed: [names] } */
export async function fetchPapers(prev) {
  const results = await pooled(PAPER_SOURCES, 2, ([, , fn]) => fn());
  const out = { failed: [] };
  results.forEach((r, i) => {
    const [id, name] = PAPER_SOURCES[i];
    out[id] = r.status === 'fulfilled' ? r.value : prev?.[id] ?? [];
    if (r.status === 'rejected') out.failed.push(name);
  });
  if (out.failed.length === PAPER_SOURCES.length) throw results[0].reason;
  return out;
}
