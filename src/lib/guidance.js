// Turns a company's own guidance wording into a revenue range, and scores it later.
const DAY = 86_400_000;
const N = String.raw`\$\s?([\d,]+(?:\.\d+)?)`;
const UNIT = String.raw`\s*(billion|million|B|M)?`;
const scale = { billion: 1e9, b: 1e9, million: 1e6, m: 1e6 };
const num = (s) => parseFloat(s.replace(/,/g, ''));

const RANGE = new RegExp(`${N}${UNIT}\\s*(?:to|and|-|–|—)\\s*\\$?\\s?([\\d,]+(?:\\.\\d+)?)${UNIT}`, 'i');
const MARGIN = new RegExp(`${N}${UNIT}[^$]{0,30}?(?:plus or minus|plus/minus|\\+/-|\\+/−|±)\\s*(?:(\\d+(?:\\.\\d+)?)\\s*(%|percent)|${N}${UNIT})`, 'i');
const POINT = new RegExp(`${N}${UNIT}`, 'i');
const TOTAL = /\b(revenues?|net sales)\b/i;
const PART = /\b(segment|subscription|product revenue|commercial|government|cloud revenue|AI[- ](?:semiconductor|optimized|revenue)|license|royalt|informatica|data center revenue|deferred)\b/i;

const AHEAD = /\b(expects?|expected|guidance|outlook|anticipates?|forecast|will be|targets?|range)\b/i;
const PAST = /\b(grew|increased|achieved|was|were|reported|record|totall?ed|delivered)\b/i;

/** [low, high] in dollars from one sentence, or null. `unit` applies when the text names none. */
function rangeIn(text, unit) {
  const m = text.match(MARGIN);
  if (m) {
    const k = scale[m[2]?.toLowerCase()] ?? unit;
    if (k) {
      const mid = num(m[1]) * k;
      const off = m[3] ? mid * num(m[3]) / 100 : num(m[5]) * (scale[m[6]?.toLowerCase()] ?? k);
      return [mid - off, mid + off];
    }
  }
  const r = text.match(RANGE);
  if (r) {
    const k2 = scale[r[4]?.toLowerCase()] ?? unit;
    const k1 = scale[r[2]?.toLowerCase()] ?? k2;
    if (k1 && k2) return [num(r[1]) * k1, num(r[3]) * k2];
  }
  const p = text.match(POINT);
  const k = scale[p?.[2]?.toLowerCase()] ?? unit;
  return p && k ? [num(p[1]) * k, num(p[1]) * k] : null;
}

/**
 * The company's revenue guidance for the next quarter. `lastRevenue` is the quarter just
 * reported: a figure far from it is for a full year or one segment, so it is skipped.
 */
export function revenueGuide(lines, lastRevenue) {
  const unit = /\bin billions\b/i.test(lines.join(' ')) ? 1e9 : undefined;
  for (const [i, line] of lines.entries()) {
    // Sentence by sentence, because one paragraph often holds both results and guidance.
    for (const sentence of line.split(/(?<=[.;”"])\s+(?=[A-Z“"])/)) {
      const at = sentence.search(TOTAL);
      if (at < 0 || PART.test(sentence.slice(0, 90)) || (PAST.test(sentence) && !AHEAD.test(sentence))) continue;
      // "Revenue guidance of $38.7B" or, in tables, the figure on the line after the label.
      for (const text of [sentence.slice(at), /\$/.test(sentence) ? '' : lines.slice(i, i + 3).join(' ')]) {
        const range = rangeIn(text, unit);
        if (!range) continue;
        const mid = (range[0] + range[1]) / 2;
        if (mid > lastRevenue * 0.7 && mid < lastRevenue * 1.7 && range[1] >= range[0] && range[1] < range[0] * 1.2) return range;
      }
    }
  }
  return null;
}

/** Above the range is a beat, inside it in line, below it a miss. A single figure gets 1% either way. */
export function score([low, high], actual) {
  const slack = high === low ? high * 0.01 : 0;
  if (actual > high + slack) return 'beat';
  return actual < low - slack ? 'missed' : 'met';
}

/**
 * A release comes out days before the SEC has its figures in structured form. Until then,
 * the new quarter's revenue is read from the release itself.
 */
function withLatest([newest], rows) {
  const last = rows.at(-1);
  if (!newest || !last || Date.parse(newest.filed) - Date.parse(last.end) < 75 * DAY) return rows;
  for (const line of [newest.title, ...newest.highlights]) {
    const at = line.search(TOTAL);
    if (at < 0 || PART.test(line.slice(0, 90)) || /guidance|outlook|expect/i.test(line)) continue;
    const range = rangeIn(line.slice(at));
    if (range && range[0] > last.revenue * 0.6 && range[0] < last.revenue * 1.8) {
      return [...rows, { end: new Date(Date.parse(last.end) + 91 * DAY).toISOString().slice(0, 10), revenue: range[0], fromRelease: true }];
    }
  }
  return rows;
}

/**
 * Guidance against what was then reported, newest first:
 * [{ end, filed, url, guide: [low, high], actual, result }]. The first has no `actual` yet.
 */
export function trackRecord(releases, known) {
  const rows = withLatest(releases, known);
  const out = [];
  for (const r of releases) {
    const filed = Date.parse(r.filed);
    // The quarter this release reported, and the one it guided to.
    const reported = [...rows].reverse().find((q) => Date.parse(q.end) < filed && filed - Date.parse(q.end) < 75 * DAY);
    const guide = reported && revenueGuide(r.guidance, reported.revenue);
    if (!guide) continue;
    const next = rows[rows.indexOf(reported) + 1];
    if (out.some((o) => o.after === reported.end)) continue;
    out.push({ after: reported.end, end: next?.end ?? null, filed: r.filed, url: r.url, guide, actual: next?.revenue ?? null, result: next ? score(guide, next.revenue) : null });
  }
  return out;
}

/** The filing showing results newer than the period ending `covers`, or null. Companies report within 75 days. */
export const reportedSince = (covers, filings) => filings.find((f) => (f.results && Date.parse(f.filed) - Date.parse(covers) > 75 * DAY)
  || (/^(10-[KQ]|20-F)$/.test(f.form) && f.period > covers)) ?? null;
