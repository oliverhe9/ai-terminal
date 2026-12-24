// Every feed the dashboard reads. Adding a host that is not yet in manifest.json?
// Add it to "host_permissions" there too, or Chrome will block the request.
//
//   type  rss            RSS or Atom feed at `url`
//         anthropic-page the article list embedded in anthropic.com/news

// Outlets the reader can open. They get a light nudge in the ranking, and their version of a
// shared story is the one linked. Top news must still show the biggest stories from everyone.
// Each outlet's name must match OUTLET_TRUST in sources.js.
export const MY_OUTLETS = /^(financial times|wsj|the wall street journal|globe & mail)$/i;
const GLOBE = 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category';
const NEWSROOM = /\/(business|investing|politics|world|canada)\/(?!personal-finance|globe-advisor|education|investment-ideas).*article-/;

// Read straight from the publishers. Never use Google News: it blocked the reader's network from
// Google Search in December 2026, and src/core/http.js now refuses any request to Google.
// `keepDays` holds on to older items, since a feed lists only its newest. `relevant` keeps only our
// subjects, for feeds that cover more than AI. `only` filters links.
//
// Times, checked against the outlets' own article pages on 23 December 2026 (src/lib/stamps.js):
//   edits   the feed's date moves when a story is edited, so its time is not shown until confirmed
//   page    the article page is open and states the first publication time, so ask it
//   fresh   the server hands out copies hours old unless the address changes
const press = (id, name, url, more) => ({ id, name, category: 'news', type: 'rss', url, keepDays: 30, relevant: true, ...more });
export const NEWS_FEEDS = [
  { id: 'techcrunch', name: 'TechCrunch', category: 'news', type: 'rss', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
  { id: 'verge', name: 'The Verge', category: 'news', type: 'rss', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' },
  { id: 'mittr', name: 'MIT Tech Review', category: 'news', type: 'rss', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed/' },
  { id: 'ft-markets', name: 'Financial Times', category: 'news', type: 'rss', url: 'https://www.ft.com/markets?format=rss', fresh: true, keepDays: 21, relevant: true },
  { id: 'globe-business', name: 'Globe & Mail', category: 'news', type: 'rss', url: `${GLOBE}/business/?outputType=xml`, keepDays: 21, relevant: true, only: NEWSROOM },
  { id: 'globe-investing', name: 'Globe & Mail', category: 'news', type: 'rss', url: `${GLOBE}/investing/?outputType=xml`, keepDays: 21, relevant: true, only: NEWSROOM },
  { id: 'ars', name: 'Ars Technica', category: 'news', type: 'rss', url: 'https://arstechnica.com/ai/feed/' },
  press('wsj-markets', 'WSJ', 'https://feeds.content.dowjones.io/public/rss/RSSMarketsMain'),
  press('wsj-business', 'WSJ', 'https://feeds.content.dowjones.io/public/rss/WSJcomUSBusiness'),
  press('marketwatch', 'MarketWatch', 'https://feeds.content.dowjones.io/public/rss/mw_topstories'),
  press('nyt-business', 'The New York Times', 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml', { edits: true }),
  press('cnbc-business', 'CNBC', 'https://www.cnbc.com/id/10001147/device/rss/rss.html', { edits: true, page: true }),
  press('cnbc-earnings', 'CNBC', 'https://www.cnbc.com/id/15839135/device/rss/rss.html', { edits: true, page: true }),
  press('bbg-industries', 'Bloomberg', 'https://feeds.bloomberg.com/industries/news.rss'),
  press('axios', 'Axios', 'https://api.axios.com/feed/'),
  press('fortune', 'Fortune', 'https://fortune.com/feed/'),
  press('insider', 'Business Insider', 'https://feeds.businessinsider.com/custom/all', { edits: true }),
  press('bbc', 'BBC', 'https://feeds.bbci.co.uk/news/technology/rss.xml', { edits: true, page: true }),
  press('guardian', 'The Guardian', 'https://www.theguardian.com/technology/artificialintelligenceai/rss', { edits: true }),
  press('wired', 'Wired', 'https://www.wired.com/feed/tag/ai/latest/rss'),
  press('semafor', 'Semafor', 'https://www.semafor.com/rss.xml', { edits: true, page: true }),
  press('toms', "Tom's Hardware", 'https://www.tomshardware.com/feeds.xml'),
  press('dcd', 'Data Center Dynamics', 'https://www.datacenterdynamics.com/en/rss/'),
  press('siliconangle', 'SiliconANGLE', 'https://siliconangle.com/category/ai/feed/'),
  press('betakit', 'BetaKit', 'https://betakit.com/feed/'),
];

// Feeds that update within minutes, read every 45 seconds. They cover more than AI, so only
// headlines that match ON_TOPIC or name a company we follow are used.
export const FAST_FEEDS = [
  { id: 'ft-ai', name: 'Financial Times', category: 'news', type: 'rss', url: 'https://www.ft.com/artificial-intelligence?format=rss', fresh: true, keepDays: 21 },
  { id: 'ft-tech', name: 'Financial Times', category: 'news', type: 'rss', url: 'https://www.ft.com/technology?format=rss', fresh: true, keepDays: 21 },
  { id: 'globe-tech', name: 'Globe & Mail', category: 'news', type: 'rss', url: `${GLOBE}/business/technology/?outputType=xml`, keepDays: 21, only: NEWSROOM },
  { id: 'cnbc-top', name: 'CNBC', category: 'news', type: 'rss', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', edits: true, page: true },
  { id: 'cnbc-tech', name: 'CNBC', category: 'news', type: 'rss', url: 'https://www.cnbc.com/id/19854910/device/rss/rss.html', edits: true, page: true },
  { id: 'bbg-tech', name: 'Bloomberg', category: 'news', type: 'rss', url: 'https://feeds.bloomberg.com/technology/news.rss' },
  { id: 'bbg-markets', name: 'Bloomberg', category: 'news', type: 'rss', url: 'https://feeds.bloomberg.com/markets/news.rss' },
  { id: 'wsj-tech', name: 'WSJ', category: 'news', type: 'rss', url: 'https://feeds.content.dowjones.io/public/rss/RSSWSJD' },
  { id: 'nyt-tech', name: 'The New York Times', category: 'news', type: 'rss', url: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml', edits: true },
];

// Official lab blogs. These fill Lab & Model Releases and also feed Top Stories.
export const LAB_FEEDS = [
  { id: 'openai', name: 'OpenAI', category: 'lab', type: 'rss', url: 'https://openai.com/news/rss.xml' },
  {
    // No RSS feed exists, so read the news page.
    id: 'anthropic', name: 'Anthropic', category: 'lab', type: 'anthropic-page', url: 'https://www.anthropic.com/news',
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
