import { EDITION } from '../config/edition.js';
import { SETTINGS } from '../config/settings.js';
import { loadCache, prune, start } from './core/scheduler.js';
import { startVisit } from './core/visits.js';
import { LABS } from '../config/companies.js';
import { addVisitor, companyFor, defineAll, ON_DEMAND } from './resources.js';
import { h } from './lib/dom.js';
import { startLive } from './core/live.js';
import { setupGreeting } from './ui/live.js';
import { offerReload } from './ui/update.js';
import { setupIndices, setupMasthead } from './ui/masthead.js';
import { refreshAges } from './ui/parts.js';
import { go, onNavigate } from './ui/router.js';
import { setupSearch } from './ui/search.js';
import { createWatchlist } from './ui/watchlist.js';
import { todayPage } from './ui/pages/today.js';
import { labsPage } from './ui/pages/labs.js';
import { learnPage } from './ui/pages/learn.js';
import { libraryPage } from './ui/pages/library.js';
import { settingsPage } from './ui/pages/settings.js';
import { loadBriefs } from './core/written.js';

/** Runs one part of the page. If it breaks, the rest still works. */
async function attempt(name, fn) {
  try {
    return await fn();
  } catch (err) {
    console.error(`[${name}]`, err);
    return null;
  }
}
const broken = () => h('div', {}, h('p', { class: 'empty' }, 'This page could not be shown. Reload the tab to try again.'));

startVisit(SETTINGS.visitGap);
// One read brings back everything, so the first draw already has the last known data.
await loadCache();
defineAll();

const page = document.getElementById('page');
const watchlist = await attempt('watchlist', () => createWatchlist(document.getElementById('watchlist'), (id) => go({ page: 'company', id })));
attempt('search', setupSearch);
attempt('indices', setupIndices);
attempt('masthead', setupMasthead);
attempt('greeting', setupGreeting);

// These are built once and kept, so going back is instant and keeps your place.
const KEPT = { today: todayPage, labs: labsPage, library: libraryPage, ...(EDITION.store && { settings: settingsPage }) };
const built = {};
const scroll = {};
let open = { page: null, close() {} };
let moved = false;

onNavigate(async (at) => {
  if (open.page in KEPT) scroll[open.page] = page.scrollTop;
  open.close();
  const opening = { page: at.page, close() {} };
  open = opening;
  if (EDITION.store) document.title = titleFor(at); // the personal version keeps Chrome's own "New Tab"
  watchlist?.select(at.page === 'company' ? at.id : null);
  if (at.page in KEPT) {
    built[at.page] ??= await attempt(at.page, KEPT[at.page]) ?? broken();
    if (open !== opening) return;
    page.replaceChildren(built[at.page]);
    page.scrollTop = scroll[at.page] ?? 0;
    if (at.id) showTerm(at.id);
    refreshAges();
    keepFocus();
    return;
  }
  // Company pages are loaded when first needed, which keeps a new tab fast.
  const [{ companyPage, labPage }, { searchPage }, briefs] = await Promise.all([
    import('./ui/pages/company.js'), import('./ui/pages/search.js'), loadBriefs(),
  ]);
  if (open !== opening) return; // moved on while loading
  if (at.name) addVisitor(at.id, at.name);
  const build = { company: () => companyPage(at, briefs[at.id]), lab: () => labPage(at), search: () => searchPage(at), learn: () => learnPage(at) }[at.page];
  const view = await attempt(at.page, build) ?? { el: broken(), close() {} };
  if (open !== opening) { view.close(); return; }
  opening.close = view.close;
  page.replaceChildren(view.el);
  page.scrollTop = 0;
  keepFocus();
});
/** The tab's title: the page, then the product. */
function titleFor(at) {
  const TITLES = { today: 'Home', labs: 'AI labs', library: 'Library', settings: 'Settings', learn: 'Learn AI', search: 'Search' };
  const name = at.page === 'company' ? companyFor(at.id)?.name ?? at.name ?? at.id : at.page === 'lab' ? LABS.find((l) => l.id === at.id)?.name ?? at.id : TITLES[at.page];
  const product = document.title.split(' · ').at(-1);
  return at.page === 'today' ? product : `${name} · ${product}`;
}
/** Scrolls the glossary to a term chosen in the search, and marks it. */
function showTerm(term) {
  page.querySelector('.found')?.classList.remove('found');
  const el = [...page.querySelectorAll('[data-term]')].find((x) => x.dataset.term === term);
  el?.classList.add('found');
  el?.scrollIntoView({ block: 'center' });
}
/** When the pressed button is gone with the old page, keyboard users continue from the new one. Never on load. */
function keepFocus() {
  if (moved && document.activeElement === document.body) page.focus({ preventScroll: true });
  moved = true;
}
document.getElementById('skip').addEventListener('click', () => page.focus());
performance.mark('drawn');

start();
if (EDITION.prices) attempt('live prices', startLive);
attempt('update check', offerReload);
prune(ON_DEMAND, SETTINGS.detailCacheMaxAge);
setInterval(refreshAges, 30_000);
