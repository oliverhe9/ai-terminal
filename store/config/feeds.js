// The feeds in the public version: only sources that offer a feed and whose terms, as read on
// 14 December 2026, do not rule out this use. AUDIT_REPORT.md has the reasons. Check a source's
// terms before adding it, and add its host to store/manifest.json (twice: permissions and CSP).
export const MY_OUTLETS = /^$/;
export const PRESS_SITES = [];
export const FAST_FEEDS = [];

export const NEWS_FEEDS = [
  { id: 'techcrunch', name: 'TechCrunch', category: 'news', type: 'rss', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', keepDays: 60 },
];

export const LAB_FEEDS = [
  { id: 'openai', name: 'OpenAI', category: 'lab', type: 'rss', url: 'https://openai.com/news/rss.xml' },
  { id: 'deepmind', name: 'DeepMind', category: 'lab', type: 'rss', url: 'https://deepmind.google/blog/rss.xml' },
  { id: 'meta', name: 'Meta', category: 'lab', type: 'rss', url: 'https://about.fb.com/news/tag/ai/feed/' },
  { id: 'meta-eng', name: 'Meta Eng', category: 'lab', type: 'rss', url: 'https://engineering.fb.com/category/ai-research/feed/' },
  { id: 'nvidia', name: 'NVIDIA', category: 'lab', type: 'rss', url: 'https://blogs.nvidia.com/feed/' },
  { id: 'mistral', name: 'Mistral', category: 'lab', type: 'rss', url: 'https://mistral.ai/rss.xml' },
];

export const PAPER_FEEDS = ['arxiv'];
