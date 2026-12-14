// The watchlist. Edit freely, then reload the extension.
//
//   ticker   Yahoo Finance symbol
//   name     short name shown in the row
//   segment  one of the SEGMENTS ids
//   about    one-line description for the detail view
//   query    optional Google News search (default: "{name}" AI)

export const SEGMENTS = [
  { id: 'semis', name: 'Compute & Semis' },
  { id: 'cloud', name: 'Hyperscalers & Cloud' },
  { id: 'infra', name: 'Infra, Network & Power' },
  { id: 'software', name: 'AI Software & Apps' },
  { id: 'frontier', name: 'Other / Frontier' },
];

export const COMPANIES = [
  { ticker: 'NVDA', name: 'NVIDIA', segment: 'semis', about: 'Designs the GPUs, networking and software that most AI models are trained and run on.' },
  { ticker: 'AMD', name: 'AMD', segment: 'semis', about: 'CPUs and Instinct AI accelerators; the main merchant GPU alternative to NVIDIA.' },
  { ticker: 'AVGO', name: 'Broadcom', segment: 'semis', about: 'Co-designs custom AI chips for hyperscalers and makes data center switching silicon.' },
  { ticker: 'TSM', name: 'TSMC', segment: 'semis', about: 'The foundry that manufactures most leading-edge AI chips.', query: '"TSMC" AI' },
  { ticker: 'ASML', name: 'ASML', segment: 'semis', about: 'Sole supplier of the EUV lithography machines needed for leading-edge chips.' },
  { ticker: 'MU', name: 'Micron', segment: 'semis', about: 'Memory maker; supplies the high-bandwidth memory (HBM) used in AI accelerators.' },
  { ticker: 'ARM', name: 'Arm', segment: 'semis', about: 'Licenses the CPU architecture used in phones and, increasingly, data centers.', query: '"Arm Holdings" AI' },
  { ticker: 'MRVL', name: 'Marvell', segment: 'semis', about: 'Custom AI silicon and optical interconnect chips for data centers.' },

  { ticker: 'MSFT', name: 'Microsoft', segment: 'cloud', about: 'Azure cloud and Copilot products; a major OpenAI shareholder and partner.' },
  { ticker: 'GOOGL', name: 'Alphabet', segment: 'cloud', about: 'Google Search, Cloud, TPU chips and the Gemini models from Google DeepMind.', query: '"Google" AI (Gemini OR Alphabet OR DeepMind OR TPU)' },
  { ticker: 'AMZN', name: 'Amazon', segment: 'cloud', about: 'AWS, the largest cloud provider; builds Trainium chips and backs Anthropic.' },
  { ticker: 'META', name: 'Meta', segment: 'cloud', about: 'Facebook, Instagram and WhatsApp; develops its own AI models and data centers.', query: '"Meta" AI (Zuckerberg OR Facebook OR Superintelligence OR Llama OR Muse)' },
  { ticker: 'ORCL', name: 'Oracle', segment: 'cloud', about: 'Databases and a fast-growing cloud that rents large AI clusters.' },
  { ticker: 'CRWV', name: 'CoreWeave', segment: 'cloud', about: 'Specialist cloud that rents GPU capacity to AI labs and hyperscalers.' },

  { ticker: 'ANET', name: 'Arista', segment: 'infra', about: 'High-speed Ethernet switches that connect large AI clusters.', query: '"Arista Networks" AI' },
  { ticker: 'VRT', name: 'Vertiv', segment: 'infra', about: 'Power and liquid-cooling equipment for data centers.' },
  { ticker: 'SMCI', name: 'Supermicro', segment: 'infra', about: 'Builds GPU servers and complete AI racks.', query: '"Supermicro" OR "Super Micro" AI' },
  { ticker: 'DELL', name: 'Dell', segment: 'infra', about: 'PCs, storage and a large AI server business.' },
  { ticker: 'VST', name: 'Vistra', segment: 'infra', about: 'Power producer with gas and nuclear plants supplying data centers.', query: '"Vistra" (AI OR nuclear OR "data center")' },
  { ticker: 'CEG', name: 'Constellation', segment: 'infra', about: 'Largest US nuclear operator; sells long-term power to tech companies.', query: '"Constellation Energy"' },

  { ticker: 'PLTR', name: 'Palantir', segment: 'software', about: 'Data and AI platforms for governments and large enterprises.' },
  { ticker: 'NOW', name: 'ServiceNow', segment: 'software', about: 'Workflow automation platform adding AI agents for IT and business teams.' },
  { ticker: 'CRM', name: 'Salesforce', segment: 'software', about: 'Customer management software and the Agentforce AI agent platform.' },
  { ticker: 'SNOW', name: 'Snowflake', segment: 'software', about: 'Cloud data platform used to store, query and build AI on company data.', query: '"Snowflake" AI (data OR SNOW OR Cortex)' },
  { ticker: 'ADBE', name: 'Adobe', segment: 'software', about: 'Creative and document software, with the Firefly generative models.' },
  { ticker: 'DDOG', name: 'Datadog', segment: 'software', about: 'Monitoring for cloud applications and AI workloads.' },

  { ticker: 'TSLA', name: 'Tesla', segment: 'frontier', about: 'Electric vehicles, self-driving software and the Optimus humanoid robot.' },
  { ticker: 'IBM', name: 'IBM', segment: 'frontier', about: 'Enterprise software, consulting, watsonx AI and quantum computing.' },
  { ticker: 'ANT', name: 'Anthropic', segment: 'frontier', about: 'AI lab that develops the Claude models. Listed on Nasdaq in November 2026.', query: '"Anthropic"' },
  { ticker: 'SPCX', name: 'SpaceX / xAI', segment: 'frontier', about: 'Rockets and Starlink, plus xAI and its Grok models. Listed on Nasdaq in June 2026.', query: '"SpaceX" AI OR "xAI" Grok' },
  // Also public and worth considering:
  // { ticker: 'CBRS', name: 'Cerebras', segment: 'semis', about: 'Wafer-scale AI chips and a fast inference cloud.' },
];

// Shown in the top bar.
export const INDICES = [
  { ticker: 'QQQ', label: 'QQQ', about: 'Nasdaq-100 ETF' },
  { ticker: 'SPY', label: 'SPY', about: 'S&P 500 ETF' },
  { ticker: 'SMH', label: 'SMH', about: 'Semiconductor ETF' },
  { ticker: '^VIX', label: 'VIX', about: 'S&P 500 volatility index' },
];

// The Labs Tracker panel. A lab with a `ticker` opens that company's stock page;
// the rest open a news-only page.
//
//   query    Google News search
//   days     how far back to search
//   match    headline must match this (case-sensitive regular expression)
//   exclude  headline must not match this
export const LABS = [
  { id: 'openai', name: 'OpenAI', query: '"OpenAI"', days: 3, match: /OpenAI/, about: 'Maker of ChatGPT and the GPT models. Private.' },
  { id: 'anthropic', name: 'Anthropic', ticker: 'ANT', query: '"Anthropic"', days: 3, match: /Anthropic/ },
  { id: 'xai', name: 'xAI', ticker: 'SPCX', query: '"xAI" OR "Grok"', days: 4, match: /\bxAI\b|\bGrok\b/ },
  { id: 'mistral', name: 'Mistral', query: '"Mistral AI"', days: 7, match: /Mistral/, about: 'French lab known for open-weight and enterprise models. Private.' },
  { id: 'cohere', name: 'Cohere', query: '"Cohere" AI', days: 14, match: /\bCohere\b/, about: 'Toronto-based lab building models for enterprise and government. Private.' },
  { id: 'ssi', name: 'Safe Superintelligence', query: '"Safe Superintelligence" OR "Ilya Sutskever"', days: 30, match: /Superintelligence|\bSSI\b|Sutskever/, exclude: /net worth|how to buy|leave openai/i, about: "Ilya Sutskever's research lab, focused only on safe superintelligence. Private." },
  { id: 'perplexity', name: 'Perplexity', query: '"Perplexity" AI', days: 7, match: /\bPerplexity\b/, about: 'AI answer engine and the Comet browser. Private.' },
  { id: 'databricks', name: 'Databricks', query: '"Databricks"', days: 7, match: /Databricks/, about: 'Data and AI platform built around the lakehouse. Private.' },
  { id: 'scale', name: 'Scale AI', query: '"Scale AI" (Meta OR startup OR lawsuit OR contract OR "data labeling" OR Pentagon OR CEO)', days: 14, match: /\bScale AI\b/, exclude: /\b(to|you|can|we|they|firms|companies|enterprises|teams|helps?|and|how|leaders|banks)\s+scale ai\b|^scale ai (across|in|with|from|adoption|projects|pilots|safely|without)\b/i, about: 'Data labeling and evaluation for AI training; Meta holds a large stake. Private.' },
];
