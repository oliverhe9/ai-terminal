// Filter chips for Top Stories. A story gets every topic whose rule matches its headline.
// Words match whole words, ignoring case. End a word with * to match any ending.
// If nothing matches, the story gets the feed's default below.

export const TOPICS = [
  { id: 'models', label: 'Models & Labs', words: [
    'openai', 'anthropic', 'claude', 'gpt*', 'chatgpt', 'gemini', 'gemma', 'deepmind', 'llama', 'mistral', 'grok', 'xai',
    'deepseek', 'qwen', 'kimi', 'cohere', 'sora', 'model', 'models', 'llm*', 'open-weight*', 'open weight*', 'agi', 'superintelligence', 'muse'] },
  { id: 'chips', label: 'Chips & Infra', words: [
    'nvidia', 'amd', 'intel', 'tsmc', 'asml', 'broadcom', 'micron', 'cerebras', 'coreweave', 'chip*', 'gpu*', 'tpu*', 'semiconductor*',
    'data center*', 'datacenter*', 'data centre*', 'nuclear', 'power grid', 'electricity', 'supercomputer*', 'hbm', 'rtx', 'dgx', 'compute', 'trainium'] },
  { id: 'funding', label: 'Funding & M&A', words: [
    'raises', 'raised', 'raising', 'funding', 'valuation', 'valued', 'series a', 'series b', 'series c', 'series d', 'seed round',
    'acquire*', 'acquisition*', 'buys', 'buying', 'merger', 'ipo', 'invest*', 'billion', 'stake', 'venture capital', 'vc', 'shares', 'earnings', 'revenue'] },
  { id: 'policy', label: 'Policy & Regulation', words: [
    'regulat*', 'law', 'laws', 'lawsuit*', 'lawmaker*', 'sue', 'sues', 'sued', 'court*', 'judge', 'congress', 'senate', 'senator*', 'white house', 'trump',
    'eu', 'european commission', 'ftc', 'doj', 'antitrust', 'copyright', 'export control*', 'ban', 'bans', 'banned', 'policy', 'pentagon',
    'government*', 'governor', 'election*', 'privacy', 'executive order'] },
  { id: 'research', label: 'Research', words: [
    'research*', 'study', 'studies', 'paper', 'scientist*', 'benchmark*', 'breakthrough*', 'math', 'mathematic*', 'proof*', 'theorem', 'physics',
    'biology', 'protein*', 'interpretability', 'alignment', 'experiment*', 'quantum'] },
  { id: 'products', label: 'Products', words: [
    'launch*', 'release*', 'introducing', 'unveil*', 'app', 'apps', 'feature*', 'rolls out', 'rolling out', 'update*', 'now available', 'assistant*',
    'copilot', 'siri', 'alexa', 'device*', 'browser', 'tool', 'tools', 'subscription', 'pricing', 'glasses', 'robot*', 'agent', 'agents'] },
];

export const DEFAULT_TOPIC = { news: null, lab: 'models' };
