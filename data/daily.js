// Today's briefing, rewritten each morning by the daily task (docs/daily-update.md).
// It is shown for 60 hours after `written`, then hidden until the next one.
//   items  headline, what happened, why it matters (the read-through), links to what was read
//   move   one practical thing to do today to add value without code, tied to the news
export const DAILY = {
  written: '2026-12-13T18:00:00-05:00',
  items: [
    {
      headline: 'Nscale pauses Anthropic’s West Virginia campus over financing',
      what: 'Construction is on hold until full project financing closes, which Nscale expects in Q1 2027. Anthropic had planned to spend up to $45B on NVIDIA capacity there. Nscale also has about $2.54B of equipment lease commitments with Dell’s finance arm.',
      why: 'The constraint on AI capacity is shifting from chips to credit. Suppliers with neocloud exposure (DELL, SMCI, VRT) now carry customer financing risk, while clouds that fund themselves gain leverage.',
      links: [{ title: 'TechCrunch', url: 'https://techcrunch.com/2026/12/10/nscales-anthropic-data-center-on-hold-as-nvidias-austerity-bites/' }, { title: 'Reuters via The Star', url: 'https://www.thestar.com.my/tech/tech-news/2026/12/12/dell-shares-slide-as-nscale-financing-woes-put-ai-data-center-project-on-hold' }],
    },
    {
      headline: 'Broadcom lifts its fiscal 2027 AI revenue target to $125B',
      what: 'Up from about $115B in September. It guided next quarter to roughly $38.7B, against LSEG consensus of $37.21B, with about $26B from AI semis. The target rests on four customers taking custom chips to high volume.',
      why: 'Evidence that the largest labs are committing to their own silicon. Positive for TSM, and a share question for NVDA. Concentration is the risk.',
      links: [{ title: 'The Next Platform', url: 'https://www.nextplatform.com/compute/2026/12/11/the-ai-xpu-business-is-still-accelerating-at-broadcom/5315969' }],
    },
    {
      headline: 'NVIDIA moves toward renting chips to regional clouds',
      what: 'Under the reported plan it would keep ownership of systems used by overseas and regional providers, in part to prevent smuggling. Large US technology companies would not be affected. Timing is unclear.',
      why: 'Upfront sales become recurring revenue, and depreciation moves onto NVIDIA’s books. It could ease neocloud funding stress, but it also makes NVIDIA a competitor to the companies it supplies.',
      links: [{ title: 'Reuters via The Standard', url: 'https://www.thestandard.com.hk/finance/article/351148/Nvidia-trades-chip-sales-for-rentals-taking-on-risks-of-aging-hardware' }, { title: 'TrendForce', url: 'https://trendforce.com/news/2026/12/11/news-nvidia-eyes-shift-to-ai-hardware-rentals-for-regional-clouds-whats-at-stake-for-neoclouds-and-team-green' }],
    },
    {
      headline: 'Micron reports Thursday, December 17, after the close',
      what: 'One preview puts consensus at $62.04B of revenue and $38.28 of adjusted EPS. Micron guided gross margin to about 86.25%.',
      why: 'The February-quarter guide matters more than the print, because it is the first to include 2027 contract pricing. It is also the next read on memory costs for server makers.',
      links: [{ title: 'Earnings preview on Finviz', url: 'https://finviz.com/news/432800/microns-whisper-sits-above-its-own-guidance-as-a-battered-stock-tests-the-memory-boom' }],
    },
  ],
  move: 'Pick one AI startup you like and work out who supplies its compute and how that supplier is funded. After the Nscale news, “what happens to us if our cloud provider has a financing problem?” is a question founders are asking too.',
};
