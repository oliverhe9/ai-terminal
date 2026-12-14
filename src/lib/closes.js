// Closing prices from the SEC's fails-to-deliver files, which list the previous day's close of each
// stock. They are free to copy, and come out two to six weeks late. No network here.
const DAY = 86_400_000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

/** The text of the first file in a zip. */
export async function unzipText(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('Not a zip file');
  const entry = view.getUint32(end + 16, true);
  const size = view.getUint32(entry + 20, true);
  const at = view.getUint32(entry + 42, true);
  const start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true);
  return new Response(new Blob([bytes.slice(start, start + size)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}

/** The trading day before a date. */
export function tradingDayBefore(date, holidays) {
  let t = Date.parse(date);
  do t -= DAY; while ([0, 6].includes(new Date(t).getUTCDay()) || holidays.includes(iso(t)));
  return iso(t);
}

/** { TICKER: [[date, close]] } for the tickers asked for, from one file's text. */
export function parseCloses(text, tickers, holidays) {
  const wanted = new Set(tickers);
  const out = {};
  for (const line of text.split('\n')) {
    const [settled, , symbol, , , price] = line.split('|');
    if (!wanted.has(symbol) || !/^\d{8}$/.test(settled) || !(Number(price) > 0)) continue;
    const date = `${settled.slice(0, 4)}-${settled.slice(4, 6)}-${settled.slice(6)}`;
    (out[symbol] ??= []).push([tradingDayBefore(date, holidays), Number(price)]);
  }
  return out;
}

/** Joins two lists of closes, oldest first, keeping about a year. */
export function joinCloses(a = [], b = []) {
  const all = [...new Map([...a, ...b])].sort((x, y) => (x[0] < y[0] ? -1 : 1));
  const oldest = all.length ? iso(Date.parse(all.at(-1)[0]) - 370 * DAY) : '';
  return all.filter(([d]) => d >= oldest);
}

/** Puts prices from before a stock split on today's scale. The files give the price of the day. */
export function adjustSplits(closes) {
  const out = closes.map((c) => [...c]);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const ratio = closes[i - 1][1] / closes[i][1];
    const times = ratio > 1 ? ratio : 1 / ratio;
    const n = Math.round(times);
    if (n < 2 || Math.abs(times / n - 1) > 0.06) continue;
    for (let j = 0; j < i; j += 1) out[j][1] *= ratio > 1 ? 1 / n : n;
  }
  return out;
}

/** The newest files that should be out, newest first: "202611a" is the first half of November 2026. */
export function fileNames(now, count) {
  const out = [];
  const d = new Date(now);
  for (let back = 0; out.length < count; back += 1) {
    const month = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - back, 1));
    const name = iso(month).slice(0, 7).replace('-', '');
    const half = (id, due) => { if (now >= due) out.push(`${name}${id}`); };
    half('b', Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 14));
    half('a', Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0) - 2 * DAY);
  }
  return out.slice(0, count);
}
