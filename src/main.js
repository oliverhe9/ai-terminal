import { SETTINGS } from '../config/settings.js';
import { loadCache, prune, start } from './core/scheduler.js';
import { startVisit } from './core/visits.js';
import { defineAll, ON_DEMAND } from './resources.js';
import { h } from './lib/dom.js';
import { createDetail } from './ui/detail.js';
import { refreshAges } from './ui/parts.js';
import { setupClocks, setupSearch, setupStrip } from './ui/topbar.js';
import { createWatchlist } from './ui/watchlist.js';
import { storiesPanel } from './ui/panels/stories.js';
import { releasesPanel } from './ui/panels/releases.js';
import { labsPanel } from './ui/panels/labs.js';
import { papersPanel } from './ui/panels/papers.js';
import { discussPanel } from './ui/panels/discuss.js';
import { learnPanel } from './ui/panels/learn.js';

/** Draws one part of the page. If it breaks, the rest still loads. */
function attempt(name, fn) {
  try {
    return fn();
  } catch (err) {
    console.error(`[${name}]`, err);
    return h('section', { class: 'panel', id: `panel-${name}` }, h('p', { class: 'empty' }, 'This panel could not be drawn. See the console for details.'));
  }
}

setupSearch();
startVisit(SETTINGS.visitGap);

// One read brings back everything, so the first draw already has the last known data.
await loadCache();
defineAll();

const grid = document.getElementById('grid');
let watchlist;
const detail = createDetail({ root: document.getElementById('detail'), grid, onChange: (ticker) => watchlist?.select(ticker) });

attempt('clocks', setupClocks);
attempt('strip', setupStrip);
attempt('watchlist', () => { watchlist = createWatchlist(document.getElementById('watchlist'), detail.openCompany); });
grid.append(
  attempt('stories', storiesPanel),
  attempt('releases', releasesPanel),
  attempt('labs', () => labsPanel(detail.openLab)),
  attempt('learn', learnPanel),
  attempt('papers', papersPanel),
  attempt('discuss', discussPanel),
);
performance.mark('drawn');

start();
prune(ON_DEMAND, SETTINGS.detailCacheMaxAge);
setInterval(refreshAges, 30_000);
