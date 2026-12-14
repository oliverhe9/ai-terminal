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

// A trusted headline about a company or lab we follow is BREAKING if it also matches this.
export const MAJOR = /\b(resign\w*|steps? down|stepping down|oust\w*|fired|reinstat\w*|(new|names?|appoints?|interim) .{0,20}(ceo|cfo|chief)|returns? as|acquir\w+|to buy|buys|merger|takeover|bankrupt\w*|ipo|halts?|halted|paus\w+|probes?|investigat\w+|sues?|sued|lawsuit|subpoena\w*|charged|bans?|banned|export (controls?|curbs?)|recalls?|outage|breach\w*|hack\w*|restat\w+|delays?|delayed|(beats?|tops?|misses) .{0,20}(estimates|expectations|forecasts?)|(raises?|cuts?|lifts?|lowers?) .{0,20}(guidance|outlook|forecast)|quarterly (results|revenue|profit)|lay(s|ing)? ?offs?|plung\w+|soars?|surges?|tumbl\w+|crash\w*|(launches|releases?|unveils?) .{0,25}(model|gpt|claude|gemini|grok|llama))\b/i;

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
  perKept: 100,           // and from each feed with keepDays
  perSearch: 70,          // and from each major-press search
  maxAgeDays: 5,          // older items are dropped from Today's reading
  labMaxAgeDays: 90,      // lab blogs post less often
};

// How much to trust an outlet, matched against its name. Anything not listed scores 0,
// and is hidden wherever the app asks for trusted news only.
export const OUTLET_TRUST = [
  { score: 3, names: /^(reuters|associated press|ap news|bloomberg(\.com)?|wsj|the wall street journal|financial times|the new york times|cnbc|bbc|the washington post|the economist|mit tech(nology)? review|the information)$/i },
  { score: 2, names: /^(the verge|techcrunch|ars technica|wired|axios|fortune|barron's|marketwatch|npr|pbs|the guardian|cnn|cnn business|business insider|politico|semafor|quartz|qz\.com|forbes|globe & mail|the globe and mail \(news\)|cbc|bnn bloomberg|nikkei asia|geekwire|scientific american|ieee spectrum|al jazeera|nbc news|abc news.*|cbs news)$/i },
  { score: 1, names: /^(venturebeat|tom's hardware|the register|engadget|cnet|pcmag|zdnet|investor's business daily|data center dynamics|utility dive|siliconangle|techradar|digitimes|south china morning post|betakit|sifted|the logic|toronto star|ctv news|global news|euronews.*|sky news|the next web|techspot|inc\.com|fast company)$/i },
];

// Used only for companies the trusted outlets rarely cover.
export const BACKUP_OUTLETS = /^(yahoo finance|investing\.com|constellation research|sdxcentral|network world|data ?cent(er|re) ?dynamics|dcd|data center knowledge|crn( magazine)?|the next platform|futurum.*)$/i;

// Headlines to hide: stock tips, price pages, live blogs, promotions and broken titles.
export const CLICKBAIT = new RegExp([
  'stock price', 'exact price', 'markets wrap', 'set for .{0,30}range', 'price today', 'stock quote', '^[a-z]+(_[a-z]+)+$', 'prediction:', 'should you (buy|sell|invest)', 'stocks? to buy', 'buy (now|today|right now)',
  'better buy', 'best .{0,30}stocks?\\b', 'is (it|now|this) .{0,20}(a buy|time to buy)', 'millionaire', 'billionaire .{0,40}(buy|sell|bought|sold|bet)', 'here.s (why i|where i|how much)', 'i.d (buy|put|invest)',
  'could (soar|skyrocket|surge)', 'no[- ]brainer', 'hint:', 'price target', '\\d+ (top|best|unstoppable|monster|incredible|magnificent)', 'motley fool', 'zacks', 'cramer', 'options? (trader|activity)',
  'dividend', 'watch(list)?: ', '^watch ', 'podcast', 'newsletter', 'coupon', 'deals?:', 'best .{0,40}deals', '% off', 'gift guide', 'how to watch', 'horoscope', 'minute briefing', 'appoints .{0,60}board', 'wordle', 'the athletic$', 'company announcement', '^not \\w+\\. not', 'stock movers', 'options chain', 'compared to competitors', 'underperforms', 'outperforms', '\\bDCF\\b', 'investor attention', 'worth betting', 'hedge funds', 'most-watched', '\\((nasdaq|nyse)\\s*:', 'stock recover', 'stocks? (is|are) trending', 'earnings call transcript', '\\(CAD HEDGED\\)', '^bloomberg talks', '^opinion \\|', 'bulls? (and|see)', 'bears? (are|see)',
].join('|'), 'i');

// Top Stories from the general press must be about tech. Each match also adds a little weight.
export const ON_TOPIC = /\bA\.?I\.?\b|artificial intelligence|nvidia|openai|anthropic|claude|chatgpt|gemini|deepmind|microsoft|google|alphabet|amazon|\bmeta\b|zuckerberg|altman|musk|\bxai\b|grok|tesla|spacex|apple|oracle|palantir|broadcom|\bamd\b|\bintel\b|tsmc|asml|micron|\bdell\b|coreweave|chip(s|maker)?\b|semiconductor|data cent(er|re)|robot|jensen|huang|\btech\b|mistral|cohere|deepseek|hyperscaler|softbank|nscale/gi;

// Wording that suggests a story explains something to a general reader.
export const EXPLAINER = /\bwhy\b|\bhow\b|what to know|what (it|this|that) means|explained|explainer|takeaways|what.s (next|behind)|\bguide\b|a look at|here.s what/i;

// Wording that suggests a story is written for engineers or specialists.
export const TECHNICAL = /\bCVE|zero[- ]day|\bSDK\b|\bAPI\b|quantiz|kernel|firmware|\bRAG\b|inference|fine-?tun|benchmark|open[- ]weight|parameter|token(s|izer)\b|latency|throughput|orchestrat|\bMCP\b|PyTorch|CUDA|Omniverse|simulation|developers?\b|pipeline|schema|retrieval|agentic|\bSQL\b|middleware|observability/i;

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
