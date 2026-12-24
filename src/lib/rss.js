import { plainText, safeUrl, truncate } from './text.js';

const first = (el, ...names) => {
  for (const n of names) {
    const found = el.getElementsByTagName(n)[0];
    if (found) return found;
  }
  return null;
};

function linkOf(el) {
  const links = [...el.getElementsByTagName('link')];
  const atom = links.find((l) => l.getAttribute('href') && (l.getAttribute('rel') ?? 'alternate') === 'alternate');
  return atom ? atom.getAttribute('href') : links[0]?.textContent;
}

/** Parses RSS or Atom into [{ title, url, ts, summary }], newest first. */
export function parseFeed(xml) {
  const doc = new DOMParser().parseFromString(xml.trim(), 'text/xml');
  const nodes = [...doc.getElementsByTagName('item'), ...doc.getElementsByTagName('entry')];
  if (!nodes.length && !/<(rss|feed|rdf:RDF)[\s>]/.test(xml)) throw new Error('Not a valid feed');
  return nodes
    .map((el) => ({
      title: plainText(first(el, 'title')?.textContent),
      url: safeUrl(linkOf(el)),
      ts: Date.parse(first(el, 'pubDate', 'published', 'updated', 'dc:date')?.textContent ?? '') || 0,
      summary: truncate(plainText(first(el, 'description', 'summary')?.textContent), 260),
    }))
    .filter((i) => i.title && i.url && i.ts)
    // Exactly midnight UTC is how a feed writes a date without a time.
    .map((i) => (i.ts % 86_400_000 === 0 ? { ...i, dateOnly: true } : i))
    .sort((a, b) => b.ts - a.ts);
}
