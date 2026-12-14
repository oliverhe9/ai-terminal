// Keeps the price stream open while the tab is visible and feeds it into the quotes.
import { COMPANIES, INDICES } from '../../config/companies.js';
import { streamPrices } from '../../providers/stream.js';
import { applyTicks } from '../lib/ticks.js';
import { patch } from './scheduler.js';

const FLUSH = 1_000; // prices are drawn together, at most once a second
let lastTick = 0;
export const streaming = () => Date.now() - lastTick < 60_000;

export function startLive() {
  let stop = null;
  let waiting = new Map();
  const sync = () => {
    if (document.hidden) { stop?.(); stop = null; } else {
      stop ??= streamPrices([...COMPANIES, ...INDICES].map((c) => c.ticker), (t) => { lastTick = Date.now(); waiting.set(t.symbol, t); });
    }
  };
  setInterval(() => {
    if (!waiting.size) return;
    const ticks = [...waiting.values()];
    waiting = new Map();
    patch('quotes', (quotes) => applyTicks(quotes, ticks));
  }, FLUSH);
  document.addEventListener('visibilitychange', sync);
  sync();
}
