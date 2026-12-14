import { FEED_LIMITS } from '../../../config/sources.js';
import { mergeFeeds } from '../../../providers/feeds.js';
import { countNew } from '../../core/visits.js';
import { subscribe } from '../../core/scheduler.js';
import { createPanel, newsRow } from '../parts.js';

/** Lab & Model Releases: posts from the official lab blogs only. */
export function releasesPanel() {
  const panel = createPanel({ id: 'releases', title: 'Lab & Model Releases' });
  subscribe('labPosts', (state) => {
    panel.setStatus(state);
    if (!state.data) return;
    const items = mergeFeeds(state.data, FEED_LIMITS.labMaxAgeDays);
    panel.setNew(countNew(items));
    panel.setRows(items, (i) => newsRow(i, { lead: i.source, source: false }), 'No recent posts.');
  });
  return panel.el;
}
