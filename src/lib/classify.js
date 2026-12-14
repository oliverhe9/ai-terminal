const escape = (s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

/** Builds one whole-word pattern per topic. A trailing * matches any ending. */
export function compileTopics(topics) {
  return topics.map((t) => {
    const words = t.words.map((w) => (w.endsWith('*') ? `${escape(w.slice(0, -1))}[\\p{L}\\p{N}.-]*` : escape(w)));
    return { id: t.id, pattern: new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.join('|')})(?![\\p{L}\\p{N}])`, 'iu') };
  });
}

/** Returns the ids of every matching topic, or [fallback] if none match. */
export function classify(title, compiled, fallback = null) {
  const hits = compiled.filter((t) => t.pattern.test(title)).map((t) => t.id);
  return hits.length || !fallback ? hits : [fallback];
}
