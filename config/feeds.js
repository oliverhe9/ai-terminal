// Every feed the dashboard reads. Adding a host that is not yet in manifest.json?
// Add it to "host_permissions" there too, or Chrome will block the request.
//
//   type  rss            RSS or Atom feed at `url`
//         google-news    Google News search for `query`
//         anthropic-page the article list embedded in anthropic.com/news

// Outlets the reader can open. They get a light nudge in the ranking, and their version of a
// shared story is the one linked. Top news must still show the biggest stories from everyone.
// "The Globe and Mail" in Google News is mostly republished stock tips, so the Globe is read only
// through its own feeds, under the name used here.
export const MY_OUTLETS = /^(financial times|wsj|the wall street journal|globe & mail)$/i;
const GLOBE = 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category';
const NEWSROOM = /\/(business|investing|politics|world|canada)\/(?!personal-finance|globe-advisor|education|investment-ideas).*article-/;

// Outlets with real reporting. Company news comes only from these.
export const PRESS_SITES = [
  'reuters.com', 'cnbc.com', 'bloomberg.com', 'wsj.com', 'apnews.com', 'nytimes.com', 'ft.com',
  'theverge.com', 'techcrunch.com', 'bbc.com', 'axios.com', 'fortune.com', 'barrons.com', 'marketwatch.com',
  'businessinsider.com',
];

export const NEWS_FEEDS = [
  { id: 'press-ai', name: 'Major press', category: 'news', type: 'google-news', press: true, days: 3, query: '"artificial intelligence" OR OpenAI OR Anthropic OR "AI chips" OR "data centers"' },
  { id: 'press-stocks', name: 'Major press: markets', category: 'news', type: 'google-news', press: true, days: 3, query: '"tech stocks" OR "AI stocks" OR "chip stocks" OR Nvidia' },
  { id: 'techcrunch', name: 'TechCrunch', category: 'news', type: 'rss', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
  { id: 'verge', name: 'The Verge', category: 'news', type: 'rss', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' },
  // VentureBeat's own feeds answer automated requests with a bot check, so use Google News.
  { id: 'venturebeat', name: 'VentureBeat', category: 'news', type: 'google-news', query: 'site:venturebeat.com', days: 7 },
  { id: 'mittr', name: 'MIT Tech Review', category: 'news', type: 'rss', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed/' },
  // `keepDays` holds on to older items, since a feed lists only its newest. `only` filters links.
  { id: 'ft-markets', name: 'Financial Times', category: 'news', type: 'rss', url: 'https://www.ft.com/markets?format=rss', keepDays: 21, relevant: true },
  { id: 'globe-business', name: 'Globe & Mail', category: 'news', type: 'rss', url: `${GLOBE}/business/?outputType=xml`, keepDays: 21, relevant: true, only: NEWSROOM },
  { id: 'globe-investing', name: 'Globe & Mail', category: 'news', type: 'rss', url: `${GLOBE}/investing/?outputType=xml`, keepDays: 21, relevant: true, only: NEWSROOM },
  { id: 'ars', name: 'Ars Technica', category: 'news', type: 'rss', url: 'https://arstechnica.com/ai/feed/' },
];

// Feeds that update within minutes, read every 45 seconds. They cover more than AI, so only
// headlines that match ON_TOPIC or name a company we follow are used.
export const FAST_FEEDS = [
  { id: 'ft-ai', name: 'Financial Times', category: 'news', type: 'rss', url: 'https://www.ft.com/artificial-intelligence?format=rss', keepDays: 21 },
  { id: 'ft-tech', name: 'Financial Times', category: 'news', type: 'rss', url: 'https://www.ft.com/technology?format=rss', keepDays: 21 },
  { id: 'globe-tech', name: 'Globe & Mail', category: 'news', type: 'rss', url: `${GLOBE}/business/technology/?outputType=xml`, keepDays: 21, only: NEWSROOM },
  { id: 'cnbc-top', name: 'CNBC', category: 'news', type: 'rss', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' },
  { id: 'cnbc-tech', name: 'CNBC', category: 'news', type: 'rss', url: 'https://www.cnbc.com/id/19854910/device/rss/rss.html' },
  { id: 'bbg-tech', name: 'Bloomberg', category: 'news', type: 'rss', url: 'https://feeds.bloomberg.com/technology/news.rss' },
  { id: 'bbg-markets', name: 'Bloomberg', category: 'news', type: 'rss', url: 'https://feeds.bloomberg.com/markets/news.rss' },
  { id: 'wsj-tech', name: 'WSJ', category: 'news', type: 'rss', url: 'https://feeds.content.dowjones.io/public/rss/RSSWSJD' },
  { id: 'nyt-tech', name: 'The New York Times', category: 'news', type: 'rss', url: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml' },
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

// Where research papers come from: hf (Hugging Face) and arxiv.
export const PAPER_FEEDS = ['hf', 'arxiv'];
