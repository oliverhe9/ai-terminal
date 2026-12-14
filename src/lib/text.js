const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };

const decodeOnce = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, e) => {
  if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? whole;
  const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
});

/** Turns feed markup into plain text. Tags go first, so an escaped "<" in a title survives. */
export const plainText = (s = '') => decodeOnce(decodeOnce(s.replace(/<\/?[a-z][^>]*>/gi, ' '))).replace(/\s+/g, ' ').trim();

export function truncate(s, max) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), Math.floor(max * 0.7)))}…`;
}

/** Returns the URL if it is a web address, otherwise null. Blocks javascript: and similar. */
export function safeUrl(url, base) {
  try {
    const u = new URL(String(url).trim(), base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}
