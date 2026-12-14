// Node has no DOMParser. This covers just what src/lib/rss.js uses, so the checks can run
// the real provider code. Chrome uses its own parser.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (w, e) =>
  (e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? w));

class Node {
  constructor(name, attrs) { this.name = name; this.attrs = attrs; this.kids = []; }
  get textContent() { return this.kids.map((k) => (typeof k === 'string' ? k : k.textContent)).join(''); }
  getAttribute(n) { return this.attrs[n] ?? null; }
  getElementsByTagName(n) {
    return this.kids.flatMap((k) => (typeof k === 'string' ? [] : [...(k.name === n ? [k] : []), ...k.getElementsByTagName(n)]));
  }
}

const TOKEN = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<[?!][^>]*>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:[^>"'/]|"[^"]*"|'[^']*'|\/(?!>))*)(\/?)>|([^<]+)/g;

globalThis.DOMParser ??= class {
  parseFromString(xml) {
    const root = new Node('#document', {});
    const stack = [root];
    for (const [, cdata, close, open, attrs, selfClosing, text] of xml.matchAll(TOKEN)) {
      const top = stack.at(-1);
      if (cdata !== undefined) top.kids.push(cdata);
      else if (close && stack.length > 1) stack.pop();
      else if (open) {
        const pairs = [...attrs.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)];
        const el = new Node(open, Object.fromEntries(pairs.map((a) => [a[1], decode(a[2] ?? a[3])])));
        top.kids.push(el);
        if (!selfClosing) stack.push(el);
      } else if (text) top.kids.push(decode(text));
    }
    return root;
  }
};
