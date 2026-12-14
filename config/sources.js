// Every feed the dashboard reads. Adding a host that is not yet in manifest.json?
// Add it to "host_permissions" there too, or Chrome will block the request.
//
//   type  rss            RSS or Atom feed at `url`
//         google-news    Google News search for `query`
//         anthropic-page the article list embedded in anthropic.com/news

export const NEWS_FEEDS = [
  { id: 'techcrunch', name: 'TechCrunch', category: 'news', type: 'rss', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
  { id: 'verge', name: 'The Verge', category: 'news', type: 'rss', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' },
  // VentureBeat's own feeds answer automated requests with a bot check, so use Google News.
  { id: 'venturebeat', name: 'VentureBeat', category: 'news', type: 'google-news', query: 'site:venturebeat.com', days: 7 },
  { id: 'mittr', name: 'MIT Tech Review', category: 'news', type: 'rss', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed/' },
  { id: 'ars', name: 'Ars Technica', category: 'news', type: 'rss', url: 'https://arstechnica.com/ai/feed/' },
];

// Official lab blogs. These fill Lab & Model Releases and also feed Top Stories.
export const LAB_FEEDS = [
  { id: 'openai', name: 'OpenAI', category: 'lab', type: 'rss', url: 'https://openai.com/news/rss.xml' },
  {
    // No RSS feed exists, so read the news page. If that breaks, fall back to a search.
    id: 'anthropic', name: 'Anthropic', category: 'lab', type: 'anthropic-page', url: 'https://www.anthropic.com/news',
    fallback: { type: 'google-news', query: 'site:anthropic.com/news', days: 60 },
  },
  { id: 'deepmind', name: 'DeepMind', category: 'lab', type: 'rss', url: 'https://deepmind.google/blog/rss.xml' },
  // ai.meta.com has no feed. These are the AI posts from Meta's newsroom and engineering blog.
  { id: 'meta', name: 'Meta', category: 'lab', type: 'rss', url: 'https://about.fb.com/news/tag/ai/feed/' },
  { id: 'meta-eng', name: 'Meta Eng', category: 'lab', type: 'rss', url: 'https://engineering.fb.com/category/ai-research/feed/' },
  { id: 'nvidia', name: 'NVIDIA', category: 'lab', type: 'rss', url: 'https://blogs.nvidia.com/feed/' },
  { id: 'mistral', name: 'Mistral', category: 'lab', type: 'rss', url: 'https://mistral.ai/rss.xml' },
];

export const FEED_LIMITS = {
  perFeed: 25,            // newest items kept from each feed
  maxAgeDays: 30,         // older items are dropped from Top Stories
  labMaxAgeDays: 90,      // lab blogs post less often
};

// Outlets to hide from Google News results (low-effort or auto-generated pages).
export const BLOCKED_OUTLETS = ['FourWeekMBA', 'Fello AI', 'Celebrity Net Worth'];

// Headlines to hide from Google News results (quote pages and broken titles).
export const BLOCKED_HEADLINES = /stock price, news, quote|stock quote price and forecast|^[a-z]+(_[a-z]+)+$/i;

export const HACKER_NEWS = {
  // Each term is searched in story titles only, then the results are merged.
  terms: ['AI', 'LLM', 'LLMs', 'Claude', 'Anthropic', 'OpenAI', 'ChatGPT', 'GPT', 'Gemini', 'DeepSeek', 'Nvidia', 'open-weight'],
  hours: 24,
  minPoints: 5,
  limit: 30,
};

export const PAPERS = {
  huggingFaceLimit: 15,
  arxivCategories: ['cs.AI', 'cs.LG'],
  arxivFetch: 100,        // newest submissions to look through
  arxivLimit: 15,         // how many to show
  // arXiv gets hundreds of submissions a day. Titles score 3 and abstracts 1 for each match.
  arxivKeywords: [
    'language model', 'LLM', 'agent', 'reasoning', 'reinforcement learning', 'alignment',
    'interpretability', 'scaling', 'inference', 'mixture of experts', 'benchmark', 'post-training',
    'world model', 'multimodal', 'safety', 'long context',
  ],
};
