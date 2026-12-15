import { safeUrl } from './text.js';

/** Creates an element. Strings become text nodes, so feed text can never inject HTML. */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v; // allowed by the content policy, unlike the attribute
    else if (k.startsWith('--')) el.style.setProperty(k, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}

const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...children);
  return el;
}

/** A link that opens in a new tab. */
/** A link that opens in a new tab. Anything but an http(s) address becomes plain text. */
export function extLink(url, attrs, ...children) {
  const href = safeUrl(url);
  return href ? h('a', { ...attrs, href, target: '_blank', rel: 'noopener noreferrer' }, ...children) : h('span', { class: attrs?.class }, ...children);
}
