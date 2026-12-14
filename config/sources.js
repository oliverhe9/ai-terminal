// How articles are judged and sorted. The feeds themselves are in feeds.js, because the store
// version has its own list (store/config/feeds.js).
export * from './feeds.js';

// A trusted headline about a company or lab we follow is BREAKING if it also matches this.
export const MAJOR = /\b(resign\w*|steps? down|stepping down|oust\w*|fired|reinstat\w*|(new|names?|appoints?|interim) .{0,20}(ceo|cfo|chief)|returns? as|acquir\w+|to buy|buys|merger|takeover|bankrupt\w*|ipo|halts?|halted|paus\w+|probes?|investigat\w+|sues?|sued|lawsuit|subpoena\w*|charged|bans?|banned|export (controls?|curbs?)|recalls?|outage|breach\w*|hack\w*|restat\w+|delays?|delayed|(beats?|tops?|misses) .{0,20}(estimates|expectations|forecasts?)|(raises?|cuts?|lifts?|lowers?) .{0,20}(guidance|outlook|forecast)|quarterly (results|revenue|profit)|lay(s|ing)? ?offs?|plung\w+|soars?|surges?|tumbl\w+|crash\w*|(launches|releases?|unveils?) .{0,25}(model|gpt|claude|gemini|grok|llama))\b/i;

export const FEED_LIMITS = {
  perFeed: 25,            // newest items kept from each feed
  perKept: 100,           // and from each feed with keepDays
  maxAgeDays: 5,          // older items are dropped from Today's reading
  labMaxAgeDays: 90,      // lab blogs post less often
};

// How much to trust an outlet, matched against its name. Anything not listed scores 0,
// and is hidden wherever the app asks for trusted news only.
export const OUTLET_TRUST = [
  { score: 3, names: /^(reuters|associated press|ap news|bloomberg(\.com)?|wsj|the wall street journal|financial times|the new york times|cnbc|bbc|the washington post|the economist|mit tech(nology)? review|the information)$/i },
  { score: 2, names: /^(the verge|techcrunch|ars technica|wired|axios|fortune|barron'?s(\.com)?|marketwatch|npr|pbs|the guardian|cnn|cnn business|business insider|politico|semafor|quartz|qz\.com|forbes|globe & mail|the globe and mail \(news\)|cbc|bnn bloomberg|nikkei asia|geekwire|scientific american|ieee spectrum|al jazeera|nbc news|abc news.*|cbs news)$/i },
  { score: 1, names: /^(venturebeat|tom's hardware|the register|engadget|cnet|pcmag|zdnet|investor's business daily|data center dynamics|utility dive|siliconangle|techradar|digitimes|south china morning post|betakit|sifted|the logic|toronto star|ctv news|global news|euronews.*|sky news|the next web|techspot|inc\.com|fast company)$/i },
];

// Used only for companies the trusted outlets rarely cover.
export const BACKUP_OUTLETS = /^(yahoo finance|mt newswires|associated press finance|benzinga|thestreet|proactive|globenewswire|business wire|pr newswire|stocktwits|24\/7 wall st\.|investing\.com|constellation research|sdxcentral|network world|data ?cent(er|re) ?dynamics|dcd|data center knowledge|crn( magazine)?|the next platform|futurum.*)$/i;

// Headlines to hide: stock tips, price pages, live blogs, promotions and broken titles.
export const CLICKBAIT = new RegExp([
  'market (report|forecast|size)', 'forecast to grow', 'stock price', 'exact price', 'markets wrap', 'set for .{0,30}range', 'price today', 'stock quote', '^[a-z]+(_[a-z]+)+$', 'prediction:', 'should you (buy|sell|invest)', 'stocks? to buy', 'buy (now|today|right now)',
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
