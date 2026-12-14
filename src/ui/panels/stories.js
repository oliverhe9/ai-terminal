import { DEFAULT_TOPIC, TOPICS } from '../../../config/topics.js';
import { FEED_LIMITS } from '../../../config/sources.js';
import { mergeFeeds } from '../../../providers/feeds.js';
import { countNew } from '../../core/visits.js';
import { getPref, setPref } from '../../core/prefs.js';
import { getState, subscribe } from '../../core/scheduler.js';
import { classify, compileTopics } from '../../lib/classify.js';
import { dedupe } from '../../lib/dedupe.js';
import { choice, createPanel, newsRow } from '../parts.js';

const compiled = compileTopics(TOPICS);

/** Top Stories: the news feeds and lab blogs together, one row per story. */
export function storiesPanel() {
  const chips = [{ id: 'all', label: 'All' }, ...TOPICS];
  let topic = chips.some((c) => c.id === getPref('topic')) ? getPref('topic') : 'all';
  const panel = createPanel({ id: 'stories', title: 'Top Stories' });
  panel.head.after(choice('chips', 'Filter by topic', chips, topic, (id) => {
    topic = id;
    setPref('topic', id);
    draw(true);
  }));

  let stories = [];
  const load = () => {
    const states = [getState('news'), getState('labPosts')];
    panel.setStatus(...states);
    if (!states.some((s) => s.data)) return;
    const merged = states.flatMap((s) => mergeFeeds(s.data, FEED_LIMITS.maxAgeDays)).sort((a, b) => b.ts - a.ts);
    stories = dedupe(merged).map((s) => ({ ...s, topics: classify(s.title, compiled, DEFAULT_TOPIC[s.category]) }));
    panel.setNew(countNew(stories));
    draw();
  };
  const draw = (resetScroll) => panel.setRows(
    stories.filter((s) => topic === 'all' || s.topics.includes(topic)), (s) => newsRow(s), 'No recent stories on this topic.', resetScroll);

  subscribe('news', load);
  subscribe('labPosts', load);
  return panel.el;
}
