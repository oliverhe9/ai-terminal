// Reads a company's earnings release the moment it is filed, and pulls out the parts that
// matter: the headline numbers, the guidance and what management said. No AI involved; the
// text shown is the company's own.
import { getJSON, getText } from '../src/core/http.js';
import { listFilings } from './filings.js';
import { htmlToText } from '../src/lib/text.js';

const HEADING = /^(?=.{6,120}$)(?!.*([.;]$|\$|%|\bpercent|\b(announces?|reports?|delivers?|raises?|raised|exceed\w*)\b))(?:.*\b)?(outlook|guidance)\b.{0,60}$/i;
const END = /^(conference call|webcast|about\b|forward[- ]looking|safe harbor|cautionary|use of non-?gaap|non-?gaap financial|contacts?\b|investor relations|media\b|earnings (call|conference)|quarterly (cash )?dividend|cfo commentary|condensed consolidated|consolidated (balance|statements)|reconciliation|.{0,50}highlights$|.{0,60}financial results$|revenue by|ceo letter|.{0,20}teleconference|_{4,}|three months ended|business (review|highlights)|recent)/i;
const BOILERPLATE = /forward-looking|undue reliance|reconcil|safe harbor|risks and uncertainties|is not able to|without unreasonable|conference call|webcast|dial-in/i;
const FIGURE = /[$€]\s?\d|\d(\.\d+)?\s?%|\bbillion\b|\bmillion\b/;
const isTable = (l) => l.replace(/[^a-z]/gi, '').length < 2.2 * l.replace(/\D/g, '').length;
const EXPECTS = /\b(expects?|expected to|guidance|outlook|anticipates?|forecast|is raising|raised)\b/i;

/** { title, highlights, guidance, quote } from the text of an earnings release. */
export function readRelease(text) {
  const all = text.split('\n').map((l) => l.replace(/^[•●▪◦·*–-]\s*/, '').trim()).filter(Boolean);
  // Everything after the first financial statement is tables.
  const tables = all.findIndex((l, i) => i > 15 && /^(condensed )?consolidated (balance sheets?|statements? of)/i.test(l));
  const lines = tables > 0 ? all.slice(0, tables) : all.slice(0, 400);

  const title = lines.slice(0, 40).find((l) => l.length > 24 && l.length < 220 && /\b(results|quarter|fiscal|revenue)\b/i.test(l) && !/^(exhibit|document|ex-)/i.test(l)) ?? '';
  const start = Math.max(0, lines.indexOf(title) + 1);
  const body = lines.slice(start);

  // The guidance section with the most figures in it.
  let guidance = [];
  let best = 0;
  body.forEach((line, i) => {
    if (!HEADING.test(line) || BOILERPLATE.test(line)) return;
    const section = [];
    for (const next of body.slice(i + 1, i + 26)) {
      if (END.test(next) || section.join('').length > 1800) break;
      if (next.length > 2 && !BOILERPLATE.test(next)) section.push(next);
    }
    const figures = section.filter((l) => FIGURE.test(l)).length;
    if (figures > best) { best = figures; guidance = section; }
  });
  if (!best) guidance = body.filter((l) => l.length > 40 && l.length < 700 && EXPECTS.test(l) && FIGURE.test(l) && !BOILERPLATE.test(l)).slice(0, 5);

  const quote = body.find((l) => /[“"]/.test(l) && /\b(said|commented|stated|added)\b/i.test(l) && l.length > 80 && l.length < 1400) ?? '';
  const highlights = body.slice(0, 70).filter((l) => l.length > 35 && l.length < 420 && FIGURE.test(l) && !isTable(l) && l !== quote && !guidance.includes(l) && !BOILERPLATE.test(l)).slice(0, 7);
  return { title, highlights, guidance, quote };
}

/** Finds and reads the press release attached to a results filing (8-K item 2.02). */
async function readFiling(cik, filing) {
  const folder = filing.url.slice(0, filing.url.lastIndexOf('/') + 1);
  const index = await getText(`${folder}${filing.id}-index.htm`, 15_000);
  const exhibits = [...index.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].flatMap(([, row]) => {
    const href = row.match(/href="(\/Archives\/edgar\/data\/[^"]+\.html?)"/i)?.[1];
    return href && />\s*EX-99/i.test(row) ? [`https://www.sec.gov${href}`] : [];
  });
  if (!exhibits.length) return { filed: filing.filed, url: filing.url, title: '', highlights: [], guidance: [], quote: '' };
  // Usually the first exhibit. Some companies put a letter or commentary there instead.
  let found = null;
  for (const url of exhibits.slice(0, 2)) {
    const read = { filed: filing.filed, url, ...readRelease(htmlToText(await getText(url, 20_000))) };
    if (!found || read.guidance.length > found.guidance.length * 2) found = read;
    if (found.highlights.length && found.guidance.length) break;
  }
  return found;
}

const KEEP = 6;

/** The last few earnings releases, newest first. Ones already read are not fetched again. */
export async function fetchReleases(cik, prev) {
  const { filings: { recent } } = await getJSON(`https://data.sec.gov/submissions/CIK${String(cik).padStart(10, '0')}.json`);
  const wanted = listFilings(cik, recent).filter((f) => f.results).slice(0, KEEP);
  const known = new Map((prev ?? []).map((r) => [r.id, r]));
  const out = [];
  let failed = null;
  for (const f of wanted) {
    try {
      out.push(known.get(f.id) ?? { id: f.id, ...await readFiling(cik, f) });
    } catch (err) { failed = err; }
  }
  if (failed && !out.length) throw failed;
  return out;
}
