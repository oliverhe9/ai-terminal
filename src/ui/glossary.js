// Underlines AI and tech terms and explains them on hover or focus. Finance terms are left alone.
import { GLOSSARY } from '../../config/glossary.js';
import { h } from '../lib/dom.js';

const lookup = new Map(GLOSSARY.filter((g) => g.ai).flatMap((g) => [g.term, ...(g.also ?? [])].map((w) => [w.toLowerCase(), g])));
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERN = new RegExp(`(?<![\\w-])(${[...lookup.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')})(?![\\w-])`, 'gi');

const tip = h('div', { class: 'tip', role: 'tooltip', id: 'tip', hidden: true });

function showTip(el, text) {
  tip.textContent = text;
  if (!tip.isConnected) document.body.append(tip);
  tip.hidden = false;
  const r = el.getBoundingClientRect();
  const below = r.bottom + 8 + tip.offsetHeight < innerHeight;
  tip.style.top = `${below ? r.bottom + 8 : r.top - 8 - tip.offsetHeight}px`;
  tip.style.left = `${Math.max(8, Math.min(r.left, innerWidth - tip.offsetWidth - 12))}px`;
}
const hideTip = () => { tip.hidden = true; };

export function termFor(word, entry = lookup.get(word.toLowerCase())) {
  if (!entry) return word;
  const el = h('span', { class: 'term', tabindex: 0, 'aria-describedby': 'tip' }, word);
  el.addEventListener('mouseenter', () => showTip(el, entry.means));
  el.addEventListener('focus', () => showTip(el, entry.means));
  el.addEventListener('mouseleave', hideTip);
  el.addEventListener('blur', hideTip);
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !tip.hidden) { e.stopPropagation(); hideTip(); } });
  return el;
}

/** Returns a function that marks each term the first time it appears on a page. */
export function createExplainer() {
  const seen = new Set();
  hideTip();
  return (text) => text.split(PATTERN).map((part, i) => {
    const entry = i % 2 ? lookup.get(part.toLowerCase()) : null;
    if (!entry || seen.has(entry)) return part;
    seen.add(entry);
    return termFor(part, entry);
  });
}
