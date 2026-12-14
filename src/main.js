import { SETTINGS } from '../config/settings.js';
import { loadCache, prune, start } from './core/scheduler.js';
import { startVisit } from './core/visits.js';
import { defineAll, ON_DEMAND } from './resources.js';
import { setupClocks, setupSearch, setupStrip } from './ui/topbar.js';
import { createWatchlist } from './ui/watchlist.js';
import { refreshAges } from './ui/parts.js';

setupSearch();
startVisit(SETTINGS.visitGap);

// One read brings back everything, so the first draw already has the last known data.
await loadCache();
defineAll();
setupClocks();
setupStrip();
createWatchlist(document.getElementById('watchlist'), (t) => console.log(t));
performance.mark('drawn');

start();
prune(ON_DEMAND, SETTINGS.detailCacheMaxAge);
setInterval(refreshAges, 30_000);
