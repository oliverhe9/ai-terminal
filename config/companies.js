// The watchlist. Edit freely, then reload the extension.
//
//   ticker   Yahoo Finance symbol
//   name     short name shown in the row
//   segment  one of the SEGMENTS ids
//   about    one-line description for the company page
//   cik      the company's SEC number (optional; looked up from the ticker if missing)
//   match    how to recognize the company in a headline (default: its name)
//   search   optional Google News search (default: the name in quotes)

export const SEGMENTS = [
  { id: 'semis', name: 'Chips', plural: 'Chip stocks' },
  { id: 'cloud', name: 'Big cloud companies', plural: 'The big cloud companies' },
  { id: 'infra', name: 'Data centers and power', plural: 'Data center and power stocks' },
  { id: 'software', name: 'AI software', plural: 'Software stocks' },
  { id: 'frontier', name: 'Everything else', plural: 'The rest of the list' },
];

export const COMPANIES = [
  { ticker: 'NVDA', cik: 1045810, name: 'NVIDIA', segment: 'semis', match: /\bnvidia/i, about: 'Designs the GPUs, networking and software that most AI models are trained and run on.' },
  { ticker: 'AMD', cik: 2488, name: 'AMD', segment: 'semis', about: 'CPUs and Instinct AI accelerators; the main merchant GPU alternative to NVIDIA.' },
  { ticker: 'AVGO', cik: 1730168, name: 'Broadcom', segment: 'semis', about: 'Co-designs custom AI chips for hyperscalers and makes data center switching silicon.' },
  { ticker: 'TSM', cik: 1046179, name: 'TSMC', segment: 'semis', match: /\btsmc\b|taiwan semi/i, about: 'The foundry that manufactures most leading-edge AI chips.' },
  { ticker: 'ASML', cik: 937966, name: 'ASML', segment: 'semis', about: 'Sole supplier of the EUV lithography machines needed for leading-edge chips.' },
  { ticker: 'MU', cik: 723125, name: 'Micron', segment: 'semis', about: 'Memory maker; supplies the high-bandwidth memory (HBM) used in AI accelerators.' },
  { ticker: 'ARM', cik: 1973239, name: 'Arm', segment: 'semis', search: '"Arm Holdings" OR "Arm chips"', match: /\bArm\b/, about: 'Licenses the CPU architecture used in phones and, increasingly, data centers.' },
  { ticker: 'MRVL', cik: 1835632, name: 'Marvell', segment: 'semis', about: 'Custom AI silicon and optical interconnect chips for data centers.' },

  { ticker: 'MSFT', cik: 789019, name: 'Microsoft', segment: 'cloud', match: /microsoft|copilot/i, about: 'Azure cloud and Copilot products; a major OpenAI shareholder and partner.' },
  { ticker: 'GOOGL', cik: 1652044, name: 'Alphabet', segment: 'cloud', search: 'Google OR Alphabet', match: /\bgoogle|alphabet|gemini|deepmind/i, about: 'Google Search, Cloud, TPU chips and the Gemini models from Google DeepMind.' },
  { ticker: 'AMZN', cik: 1018724, name: 'Amazon', segment: 'cloud', match: /\bamazon|\bAWS\b/i, about: 'AWS, the largest cloud provider; builds Trainium chips and backs Anthropic.' },
  { ticker: 'META', cik: 1326801, name: 'Meta', segment: 'cloud', search: '"Meta" AI', match: /\bMeta\b|Facebook|Zuckerberg|Instagram|WhatsApp/, about: 'Facebook, Instagram and WhatsApp; develops its own AI models and data centers.' },
  { ticker: 'ORCL', cik: 1341439, name: 'Oracle', segment: 'cloud', about: 'Databases and a fast-growing cloud that rents large AI clusters.' },
  { ticker: 'CRWV', cik: 1769628, name: 'CoreWeave', segment: 'cloud', about: 'Specialist cloud that rents GPU capacity to AI labs and hyperscalers.' },

  { ticker: 'ANET', cik: 1596532, name: 'Arista', segment: 'infra', search: '"Arista Networks"', about: 'High-speed Ethernet switches that connect large AI clusters.' },
  { ticker: 'VRT', cik: 1674101, name: 'Vertiv', segment: 'infra', about: 'Power and liquid-cooling equipment for data centers.' },
  { ticker: 'SMCI', cik: 1375365, name: 'Supermicro', segment: 'infra', search: '"Super Micro" OR Supermicro', match: /super ?micro/i, about: 'Builds GPU servers and complete AI racks.' },
  { ticker: 'DELL', cik: 1571996, name: 'Dell', segment: 'infra', match: /\bDell\b/, about: 'PCs, storage and a large AI server business.' },
  { ticker: 'VST', cik: 1692819, name: 'Vistra', segment: 'infra', about: 'Power producer with gas and nuclear plants supplying data centers.' },
  { ticker: 'CEG', cik: 1868275, name: 'Constellation', segment: 'infra', search: '"Constellation Energy"', about: 'Largest US nuclear operator; sells long-term power to tech companies.' },

  { ticker: 'PLTR', cik: 1321655, name: 'Palantir', segment: 'software', about: 'Data and AI platforms for governments and large enterprises.' },
  { ticker: 'NOW', cik: 1373715, name: 'ServiceNow', segment: 'software', about: 'Workflow automation platform adding AI agents for IT and business teams.' },
  { ticker: 'CRM', cik: 1108524, name: 'Salesforce', segment: 'software', about: 'Customer management software and the Agentforce AI agent platform.' },
  { ticker: 'SNOW', cik: 1640147, name: 'Snowflake', segment: 'software', search: 'Snowflake data', match: /\bSnowflake/, about: 'Cloud data platform used to store, query and build AI on company data.' },
  { ticker: 'ADBE', cik: 796343, name: 'Adobe', segment: 'software', about: 'Creative and document software, with the Firefly generative models.' },
  { ticker: 'DDOG', cik: 1561550, name: 'Datadog', segment: 'software', about: 'Monitoring for cloud applications and AI workloads.' },

  { ticker: 'TSLA', cik: 1318605, name: 'Tesla', segment: 'frontier', about: 'Electric vehicles, self-driving software and the Optimus humanoid robot.' },
  { ticker: 'IBM', cik: 51143, name: 'IBM', segment: 'frontier', about: 'Enterprise software, consulting, watsonx AI and quantum computing.' },
  { ticker: 'ANT', cik: 2130357, name: 'Anthropic', segment: 'frontier', about: 'AI lab that develops the Claude models. Listed on Nasdaq in November 2026.' },
  { ticker: 'SPCX', cik: 1181412, name: 'SpaceX / xAI', segment: 'frontier', search: 'SpaceX OR xAI', match: /spacex|\bxAI\b|\bGrok\b/i, about: 'Rockets and Starlink, plus xAI and its Grok models. Listed on Nasdaq in June 2026.' },
  // Also public and worth considering:
  // { ticker: 'CBRS', name: 'Cerebras', segment: 'semis', about: 'Wafer-scale AI chips and a fast inference cloud.' },
];

// Shown in the top bar.
export const INDICES = [
  { ticker: 'QQQ', label: 'Nasdaq-100', about: '100 large, mostly tech companies (the QQQ fund)' },
  { ticker: 'SPY', label: 'S&P 500', about: 'The 500 largest US companies (the SPY fund)' },
  { ticker: 'SMH', label: 'Chip stocks', about: 'Chip companies as a group (the SMH fund)' },
  { ticker: '^VIX', label: 'Fear index', neutral: true, about: 'The VIX. Higher means investors expect bigger swings; under 20 is calm' },
];

// The AI labs page. A lab with a `ticker` opens that company's stock page;
// the rest open a news-only page.
//
//   query    Google News search
//   match    headline must match this (case-sensitive regular expression)
//   exclude  headline must not match this
export const LABS = [
  { id: 'openai', name: 'OpenAI', query: '"OpenAI"', match: /OpenAI/, about: 'Maker of ChatGPT and the GPT models. Private.' },
  { id: 'anthropic', name: 'Anthropic', ticker: 'ANT', query: '"Anthropic"', match: /Anthropic/ },
  { id: 'xai', name: 'xAI', ticker: 'SPCX', query: '"xAI" OR "Grok"', match: /\bxAI\b|\bGrok\b/ },
  { id: 'mistral', name: 'Mistral', query: '"Mistral AI"', match: /Mistral/, about: 'French lab known for open-weight and enterprise models. Private.' },
  { id: 'cohere', name: 'Cohere', query: '"Cohere" AI', match: /\bCohere\b/, about: 'Toronto-based lab building models for enterprise and government. Private.' },
  { id: 'ssi', name: 'Safe Superintelligence', query: '"Safe Superintelligence" OR "Ilya Sutskever"', match: /Superintelligence|\bSSI\b|Sutskever/, exclude: /net worth|how to buy|leave openai/i, about: "Ilya Sutskever's research lab, focused only on safe superintelligence. Private." },
  { id: 'perplexity', name: 'Perplexity', query: '"Perplexity" AI', match: /\bPerplexity\b/, about: 'AI answer engine and the Comet browser. Private.' },
  { id: 'databricks', name: 'Databricks', query: '"Databricks"', match: /Databricks/, about: 'Data and AI platform built around the lakehouse. Private.' },
  { id: 'scale', name: 'Scale AI', query: '"Scale AI" (Meta OR startup OR lawsuit OR contract OR "data labeling" OR Pentagon OR CEO)', match: /\bScale AI\b/, exclude: /\b(to|you|can|we|they|firms|companies|enterprises|teams|helps?|and|how|leaders|banks)\s+scale ai\b|^scale ai (across|in|with|from|adoption|projects|pilots|safely|without)\b/i, about: 'Data labeling and evaluation for AI training; Meta holds a large stake. Private.' },
];
