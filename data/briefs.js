// Written company summaries, one per ticker. These do not update on their own: the page shows
// a notice when a company has reported since `written`. See README for how to refresh them.
//
//   quarter   which results this covers; `covers` is the date that period ended
//   source    the company's own results filing
//   guidance  next: latest forecast. past: earlier forecasts against what happened.
//             result is 'beat' (above the range), 'met' (inside it) or 'missed' (below it)
//   changes   the same item in earlier and current reports
//   related   other companies (ticker, or lab id from config/companies.js)
const WRITTEN = '2026-12-13';
const sec = (path) => `https://www.sec.gov/Archives/edgar/data/${path}`;

const ALL = {
  NVDA: {
    quarter: 'August to October 2026', covers: '2026-10-25', source: sec('0001045810/000104581026000088/q3fy27pr.htm'),
    business: 'Designs the GPUs that train and run most AI, plus the networking and software that tie thousands of them together.',
    summary: [
      'NVIDIA sold $115.8 billion in three months, about double a year ago and 20% more than the quarter before. Data centers were $107.6 billion of that.',
      'The stock still slipped 2.9% the next day. When a company is expected to beat, a beat alone is not always enough, and it warned that its profit margin will dip.',
    ],
    drivers: [
      'Cloud companies and AI labs are still buying as many AI chips as they can get. Data center sales rose 110% in a year.',
      'Its newest system, Vera Rubin, is starting to ship alongside the current Blackwell chips.',
      'Sales outside data centers (gaming, workstations, cars) rose 42% to $8.2 billion.',
    ],
    meaning: [
      'Its sales are the best single reading of AI spending. While they grow this fast, the buildout has not slowed.',
      'Gross margin is expected to fall from about 75% to 71–72%. It still keeps far more of each dollar than any other chip maker, but less than before.',
    ],
    watch: ['Reports that NVIDIA may rent systems to some smaller cloud companies instead of selling them. That would spread out when it gets paid.', 'China: its forecast assumes no data center chip sales there at all.'],
    guidance: {
      next: { period: 'November 2026 to January 2027', said: 'Revenue of $130.0 billion, give or take 3%. Gross margin of 71% to 72%. The quarter has an extra week, which helps a little.' },
      past: [
        { period: 'Aug–Oct 2026', said: 'Revenue of $108.0 billion ±2%', actual: '$115.8 billion', result: 'beat', why: 'Data center demand grew 21% in one quarter, faster than planned.', links: [{ title: 'Results release', url: 'https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2027' }] },
        { period: 'May–Jul 2026', said: 'Revenue of $91.0 billion ±2%', actual: '$96.2 billion', result: 'beat', why: 'Data center sales rose 18% from the quarter before.' },
      ],
    },
    changes: [
      { topic: 'Inventory', before: '$19.8 billion a year ago', now: '$39.7 billion. It is stocking up for the new product line. This is a risk only if demand slows.' },
      { topic: 'Long-term debt', before: '$7.5 billion in April', now: '$32.4 billion, after borrowing in the summer.' },
      { topic: 'Share buybacks', before: '$99 billion still approved in July', now: '$227 billion, after the board added $150 billion.' },
    ],
    related: [
      { id: 'TSM', how: 'Makes nearly all of its advanced chips.' }, { id: 'MU', how: 'Supplies the fast memory (HBM) stacked beside its chips.' },
      { id: 'AMD', how: 'Its closest rival in AI chips.' }, { id: 'AVGO', how: 'Helps big customers design their own chips, the main alternative to buying NVIDIA’s.' },
      { id: 'CRWV', how: 'Buys its chips, rents them out, and counts NVIDIA as an investor.' }, { id: 'DELL', how: 'Builds its chips into finished servers.' },
    ],
  },
  AMD: {
    quarter: 'July to September 2026', covers: '2026-09-26', source: sec('2488/000000248826000188/amd-20261103.htm'),
    business: 'Makes processors for servers and PCs, and the main competing AI chips to NVIDIA’s.',
    summary: [
      'Revenue rose 45% to $13.4 billion, a record. Data center sales nearly doubled to $8.55 billion, so most of AMD is now a data center business.',
      'What moved the stock was the next quarter: AMD expects about $17 billion, a jump of more than a quarter in three months. Shares rose about 8%.',
    ],
    drivers: ['Its MI450 AI chips launched and started shipping to large customers.', 'Cloud companies kept buying its EPYC server processors. AI needs ordinary processors too, not only GPUs.', 'Gaming sales fell about 40%, which hid some of the strength.'],
    meaning: ['There is room for a second AI chip supplier. Large buyers do not want to depend on NVIDIA alone.', 'It earns less per dollar of sales than NVIDIA: gross margin is about 54% against 75%.'],
    watch: ['Whether MI450 shipments ramp up as fast as the forecast needs.', 'Profit margins, which came in slightly under hopes.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Revenue of about $17 billion, give or take 3%.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Revenue of about $13.0 billion ±$0.3 billion', actual: '$13.4 billion', result: 'beat', why: 'Data center sales grew 97% as MI450 launched and server processors sold well.', links: [{ title: 'Constellation: data center revenue nearly doubles', url: 'https://www.constellationr.com/insights/news/amd-q3-shines-data-center-revenue-nearly-doubles' }] }],
    },
    changes: [
      { topic: 'Inventory', before: '$8.5 billion in June', now: '$11.5 billion, built up ahead of MI450 shipments.' },
      { topic: 'Long-term debt', before: '$2.4 billion in June', now: '$7.1 billion.' },
      { topic: 'Gross margin', before: '51.7% a year ago', now: '53.9%.' },
    ],
    related: [
      { id: 'NVDA', how: 'The market leader it is chasing in AI chips.' }, { id: 'TSM', how: 'Manufactures its chips.' }, { id: 'openai', how: 'Signed a multi-year deal to use AMD’s AI chips.' },
      { id: 'META', how: 'A large buyer of its AI chips and server processors.' }, { id: 'ARM', how: 'Arm-based server chips compete with its EPYC line.' },
    ],
  },
  AVGO: {
    quarter: 'August to October 2026', covers: '2026-11-01', source: sec('0001730168/000173016826000089/avgo-11012026x8kxex99.htm'),
    business: 'Co-designs custom AI chips for a few giant customers, makes networking chips, and owns business software such as VMware.',
    summary: [
      'Revenue almost doubled to $35.4 billion. AI chips alone brought in $22.3 billion, up 245% in a year and 63% of the total.',
      'It also raised its AI sales target for the coming year to $125 billion from $115 billion. The stock rose 8.7% on December 11.',
    ],
    drivers: ['Custom AI chips, which it calls XPUs, grew 270% and make up about three quarters of its AI sales.', 'VMware helped software grow 28% to $8.9 billion.', 'Its other chips (phones, broadband, storage) barely grew.'],
    meaning: ['The largest AI companies are serious about designing their own chips to rely less on NVIDIA.', 'It depends on very few buyers: four customers are expected to take its high-volume custom chips this year.'],
    watch: ['Gross margin is expected to slip from 73% to about 71%, because custom chips earn less than software.', 'Data center delays, which the CEO said are possible but not expected to matter much.'],
    guidance: {
      next: { period: 'November 2026 to January 2027', said: 'Revenue of about $38.7 billion, double a year earlier, including $26 billion from AI chips.' },
      past: [{ period: 'Aug–Oct 2026', said: 'Revenue of about $34.8 billion', actual: '$35.4 billion', result: 'beat', why: 'AI chips and software both came in ahead of plan. Software was $8.9 billion against a forecast of $8.7 billion.', links: [{ title: 'Constellation: chip revenue surges', url: 'https://www.constellationr.com/insights/news/broadcom-q4-shines-chip-revenue-surges-254' }] }],
    },
    changes: [
      { topic: 'Signed orders (backlog)', before: '$27.5 billion in August 2025', now: '$179.2 billion in August 2026. Most of the jump came in one quarter, from large AI chip contracts.' },
      { topic: 'Full-year AI sales target', before: '$115 billion', now: '$125 billion.' },
      { topic: 'Buybacks', before: 'An earlier program', now: 'A new one of up to $20 billion through the end of 2027.' },
    ],
    related: [
      { id: 'GOOGL', how: 'Its biggest custom chip partner: they build the TPU together.' }, { id: 'META', how: 'Designs its own AI chips with Broadcom.' }, { id: 'openai', how: 'Is developing custom chips with Broadcom.' },
      { id: 'ANT', how: 'Uses large amounts of Google TPU capacity, which Broadcom helps make.' }, { id: 'MRVL', how: 'Its main rival in custom chips.' }, { id: 'TSM', how: 'Manufactures its chips.' },
    ],
  },
  TSM: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('0001046179/000104617926000726/a3q26e_withguidancexfinal.htm'),
    business: 'The factory behind most advanced chips. NVIDIA, Apple, AMD and others design them; TSMC makes them.',
    summary: [
      'Revenue was $46.7 billion, up 41% in a year and above the top of its own forecast.',
      'Gross margin was 66.4%. That is very high for a manufacturer, though down from 67.7% because its newest production lines are still getting up to speed.',
    ],
    drivers: ['Chips for AI and high-performance computing are now 68% of its sales.', 'The CEO said demand for AI chips is still greater than it can supply.', 'Starting up its new 2-nanometer process costs money before it earns much, which trims margins.'],
    meaning: ['Almost every AI chip company depends on it, so its forecast is an early signal for all of them.', 'With no real substitute for its most advanced factories, it can hold prices.'],
    watch: ['Tension around Taiwan, the biggest risk to the whole industry.', 'How much the 2-nanometer ramp-up weighs on margins.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Revenue of $52.3 to $54.3 billion and gross margin of 65% to 67%. It expects the full year to grow about 44% in US dollars.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Revenue of $44.6 to $45.8 billion; gross margin of 65% to 67%', actual: '$46.7 billion; 66.4%', result: 'beat', why: 'AI chip orders kept arriving faster than expected.', links: [{ title: 'CRN Asia: revenue tops guidance', url: 'https://www.crnasia.com/news/2026/components-and-peripherals/tsmc-third-quarter-revenue-tops-guidance-as-ceo-says-ai-dema' }] }],
    },
    changes: [
      { topic: 'Gross margin', before: '67.7% the quarter before', now: '66.4%, diluted by the new process.' },
      { topic: 'Quarterly revenue', before: 'About $33 billion a year ago', now: '$46.7 billion.' },
    ],
    related: [
      { id: 'NVDA', how: 'One of its largest customers.' }, { id: 'ASML', how: 'Sells it the only machines that can print its most advanced chips.' }, { id: 'AMD', how: 'Makes its processors and AI chips here.' },
      { id: 'AVGO', how: 'Custom AI chips for Google and others are made here.' }, { id: 'ARM', how: 'Many of the chips it makes use Arm designs.' },
    ],
  },
  ASML: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('0000937966/000162828026065813/pressreleasefinancialresul.htm'),
    business: 'The only maker of EUV machines, which print the finest patterns on advanced chips. Each costs hundreds of millions of dollars.',
    summary: [
      'Sales reached a record €11.7 billion, near the top of its forecast, and profit was €5.0 billion.',
      'It sold 113 new machines, up from 86 the quarter before, and expects a much bigger final quarter of the year.',
    ],
    drivers: ['Chip factories are expanding to keep up with AI, so they need more machines.', 'Servicing and upgrading machines already in use brought in €3.3 billion, more than planned, and lifted margins.'],
    meaning: ['It sits at the very start of the chain: its orders show what chip makers expect to need in two or three years.', 'It says it cannot build enough machines to meet demand in 2027 or 2028. That supports prices but limits how fast the whole industry can grow.'],
    watch: ['Rules on what it can sell to China, which change often.', 'Whether it can raise production faster than planned.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Sales of €14.2 to €15.2 billion with a gross margin around 57%. Full-year sales of €44 to €45 billion.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Sales of €11 to €12 billion; gross margin of 55% to 57%', actual: '€11.7 billion; 57.5%', result: 'met', why: 'Sales were in range. Margin beat it, thanks to more service and upgrade work.', links: [{ title: 'Storage Newsletter: full results', url: 'https://www.storagenewsletter.com/?p=306155' }] }],
    },
    changes: [
      { topic: 'New machines sold', before: '86 the quarter before', now: '113.' },
      { topic: 'Full-year sales', before: '€32.7 billion in 2025', now: '€44 to €45 billion expected for 2026.' },
      { topic: 'Limit on growth', before: 'Whether customers would order enough', now: 'How many machines it can build.' },
    ],
    related: [
      { id: 'TSM', how: 'Its biggest customer for advanced machines.' }, { id: 'MU', how: 'Buys its machines to make memory.' }, { id: 'NVDA', how: 'Depends on ASML indirectly: no machines, no advanced chips.' },
    ],
  },
  MU: {
    quarter: 'June to August 2026', covers: '2026-09-03', source: sec('723125/000072312526000018/mu-20260930.htm'),
    business: 'Makes memory chips: the short-term memory (DRAM) and storage (NAND) inside every phone, PC and AI server.',
    summary: [
      'Revenue was $54.2 billion, nearly five times the $11.3 billion of a year ago. It kept about 70 cents of every dollar as profit, which is extraordinary for a memory company.',
      'The reason is a shortage. AI servers use enormous amounts of memory, there is not enough to go around, and prices have soared.',
    ],
    drivers: ['Higher prices did most of the work. Gross margin went from 45% to 87% in a year.', 'High-bandwidth memory (HBM), the kind used in AI chips, grew faster than the rest of the company.', 'Large customers are signing multi-year contracts to lock in supply.'],
    meaning: ['Memory has always gone through booms and busts. Long contracts could soften the next bust, but this much profit also encourages everyone to build more factories.', 'Its boom is a cost for others. PC, phone and server makers are paying much more for memory.'],
    watch: ['Its next results, due within days. They are a test of whether prices are still rising.', 'New factories from Samsung and SK Hynix.'],
    guidance: {
      next: { period: 'September to November 2026', said: 'Revenue of $61.5 billion ±$1.5 billion. It expects every quarter of the fiscal year to be bigger than the last.' },
      past: [{ period: 'Jun–Aug 2026', said: 'Revenue of $50.0 billion ±$1.0 billion; gross margin of about 86%', actual: '$54.2 billion; 87%', result: 'beat', why: 'Memory prices kept climbing during the quarter because supply stayed short.', links: [{ title: 'Micron’s prepared remarks', url: 'https://s25.q4cdn.com/621799436/files/doc_financials/2026/q4/Q4-FY26-Prepared-Remarks.pdf' }] }],
    },
    changes: [
      { topic: 'Signed contracts (backlog)', before: '$5 billion in May', now: '$134 billion, after signing long-term supply deals.' },
      { topic: 'Cash paid up front by customers', before: '$0.4 billion in May', now: '$13 billion. Buyers are paying early to secure memory.' },
      { topic: 'Debt', before: '$11.5 billion a year ago', now: '$2.8 billion.' },
    ],
    related: [
      { id: 'NVDA', how: 'A key buyer of its HBM memory for AI chips.' }, { id: 'AMD', how: 'Also uses its HBM.' }, { id: 'DELL', how: 'Pays more for memory, and passes some of it on to PC buyers.' }, { id: 'ASML', how: 'Supplies machines for its factories.' },
    ],
  },
  ARM: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: 'https://newsroom.arm.com/news/arm-q2-fye27-results',
    business: 'Designs the basic blueprint used in almost every phone chip and, more and more, in data centers. It earns fees and royalties, and has begun selling a chip of its own.',
    summary: [
      'Revenue rose 27% to $1.44 billion, slightly above the top of its forecast.',
      'The mix was uneven. Licensing fees jumped 50%, but royalties, the steadier income it earns on every chip sold, grew only 8% when it had expected low double digits.',
    ],
    drivers: ['Companies paid more up front to license newer designs.', 'Royalties from data center chips about doubled, but phones, its biggest royalty source, were weak.'],
    meaning: ['More data centers are using Arm-based processors in place of Intel’s and AMD’s.', 'By selling its own chip, it starts to compete with some of its customers. That could bring in much more money, or strain relationships.'],
    watch: ['Royalty growth. Licensing is lumpy; royalties show the real trend.', 'Sales of its own AGI CPU. It aims for up to $2 billion over two years.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Revenue of $1.54 billion ±$50 million.' },
      past: [
        { period: 'Jul–Sep 2026', said: 'Revenue of $1.38 billion ±$50 million', actual: '$1.44 billion', result: 'beat', why: 'License deals brought in $773 million, far more than expected.', links: [{ title: 'Arm’s results summary', url: 'https://newsroom.arm.com/news/arm-q2-fye27-results' }] },
        { period: 'Jul–Sep 2026 royalties', said: 'Growth in the low teens', actual: '8%', result: 'missed', why: 'Analysts had looked for about $721 million; royalties were $670 million.' },
      ],
    },
    changes: [
      { topic: 'What drives growth', before: 'Royalties grew 22% the quarter before', now: 'Licensing, up 50%. Royalties slowed to 8%.' },
      { topic: 'Contracts not yet billed', before: '$2.12 billion in June', now: '$2.42 billion.' },
      { topic: 'Net income', before: '$0.24 billion a year ago', now: '$0.13 billion, as it spends more on building its own chips.' },
    ],
    related: [
      { id: 'NVDA', how: 'Uses Arm designs in its Grace and Vera processors.' }, { id: 'AMZN', how: 'Its Graviton server chips are based on Arm.' }, { id: 'TSM', how: 'Makes most Arm-based chips.' }, { id: 'AMD', how: 'Competes with Arm in server processors.' },
    ],
  },
  MRVL: {
    quarter: 'August to October 2026', covers: '2026-10-31', source: sec('1835632/000110465926133339/tm2630233d3_8k.htm'),
    business: 'Makes chips that move data around data centers, often as light through fiber, and co-designs custom AI chips.',
    summary: [
      'Revenue rose 52% to $3.16 billion, almost exactly what it had forecast. Data centers were 84% of it.',
      'The outlook was the news: next quarter should jump to about $3.9 billion, and it lifted its target for the following year to more than $22 billion.',
    ],
    drivers: ['Optical parts that connect AI chips across a data center are in heavy demand.', 'Its custom chip business should grow more than 20% this year, and more than double next year.'],
    meaning: ['As AI systems get larger, moving data between chips matters as much as the chips. That is its specialty.', 'Like Broadcom, it relies on a few very large customers.'],
    watch: ['Whether a new large customer for custom chips starts on time.'],
    guidance: {
      next: { period: 'November 2026 to January 2027', said: 'Revenue of $3.9 billion ±5%. Data center sales should more than double from a year earlier.' },
      past: [{ period: 'Aug–Oct 2026', said: 'Revenue of $3.15 billion ±5%', actual: '$3.16 billion', result: 'met', why: 'Data center sales grew 75%, as planned.', links: [{ title: 'Futurum: optical demand lifts the outlook', url: 'https://futurumgroup.com/insights/marvell-q3-fy-2027-optical-demand-lifts-fy28-outlook-past-22b/' }] }],
    },
    changes: [
      { topic: 'Next fiscal year’s sales target', before: '$18 to $20 billion earlier this year (reports differ)', now: 'More than $22 billion.' },
      { topic: 'Inventory', before: '$1.0 billion a year ago', now: '$1.6 billion, ahead of bigger shipments.' },
      { topic: 'Net income', before: '$1.9 billion a year ago, lifted by a one-time gain', now: '$0.69 billion. The drop is not a sign of a weaker business.' },
    ],
    related: [
      { id: 'AVGO', how: 'Its larger rival in custom and networking chips.' }, { id: 'AMZN', how: 'Works with Marvell on its Trainium AI chips.' }, { id: 'MSFT', how: 'Works with Marvell on custom chips.' }, { id: 'TSM', how: 'Makes its chips.' },
    ],
  },
  MSFT: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('789019/000119312526436122/msft-20261028.htm'),
    business: 'Sells Windows, Office and the Azure cloud. It owns about a quarter of OpenAI and puts AI “Copilots” in its products.',
    summary: [
      'Revenue rose 19% to $92.3 billion, above its forecast. Azure, its cloud, grew 48% to $33.2 billion, faster than the 42% of the quarter before.',
      'It is spending heavily to keep up: $39.4 billion on buildings and equipment, about double a year ago.',
    ],
    drivers: ['Companies are renting more AI computing. Azure beat its own target even though some data center space arrived late.', 'OpenAI alone brought in $10 billion of revenue in the quarter.', 'Windows and consumer products shrank 3%.'],
    meaning: ['The limit on Azure’s growth is how fast data centers can be built, not demand.', 'OpenAI is both a major customer and a major investment. That helps while OpenAI grows, and concentrates the risk if it stumbles.'],
    watch: ['Whether spending turns into profit. Gross margin slipped from 69% to 67.8% in a year.', 'How many businesses pay extra for Copilot.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Revenue of $96.0 to $97.1 billion, about 19% growth.' },
      note: 'Microsoft gives its forecast on the earnings call and not in its filings, so these figures come from press reports of the call.',
      past: [
        { period: 'Jul–Sep 2026', said: 'Revenue of $89.85 to $90.95 billion', actual: '$92.3 billion', result: 'beat', why: 'Azure grew faster than planned.', links: [{ title: 'Redmond Magazine: Azure and AI fuel growth', url: 'https://redmondmag.com/articles/2026/10/30/microsoft-revenue-jumps-as-azure-and-ai-demand--fuel-growth.aspx' }] },
        { period: 'Azure, same quarter', said: 'About 45% growth', actual: '48% growth', result: 'beat', why: 'Demand stayed ahead of supply, even with some data center space arriving late.' },
      ],
    },
    changes: [
      { topic: 'Signed cloud contracts', before: '$398 billion a year ago', now: '$683 billion. Nearly flat since June, after OpenAI’s large commitment.' },
      { topic: 'Quarterly spending on equipment', before: '$19.4 billion a year ago', now: '$39.4 billion.' },
      { topic: 'How it reports', before: 'Three business segments', now: 'Two, starting this fiscal year, so older segment numbers do not line up.' },
    ],
    related: [
      { id: 'openai', how: 'Microsoft owns about 24% and is a main cloud provider.' }, { id: 'AMZN', how: 'The larger cloud rival.' }, { id: 'GOOGL', how: 'Rival in cloud, search and AI models.' },
      { id: 'NVDA', how: 'Supplies most of its AI chips.' }, { id: 'CRWV', how: 'Microsoft rents extra AI capacity from it.' }, { id: 'CEG', how: 'Is restarting a nuclear reactor to power its data centers.' },
    ],
  },
  GOOGL: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1652044/000165204426000080/goog-20261028.htm'),
    business: 'Owns Google Search, YouTube, Android and Google Cloud, makes the Gemini AI models, and designs its own AI chips (TPUs).',
    summary: [
      'Revenue rose 25% to $127.6 billion. Google Cloud doubled to $30.7 billion and became far more profitable.',
      'Profit fell about a quarter to $26 billion, but not because of the business. The value of its SpaceX stake dropped $8.2 billion on paper. Profit from operations rose 30%.',
    ],
    drivers: ['Cloud revenue grew 103% as companies rented its AI chips and models.', 'Search growth slowed, and ad sales came in a little under expectations.', 'It spent $51.4 billion on equipment, more than the cash the business generated.'],
    meaning: ['Cloud is taking over from search as the growth engine.', 'It is one of few companies with its own chips, models and customers, which helps keep its costs down.'],
    watch: ['Spending will rise “significantly” in 2027. Cash left over was already negative $9.1 billion.', 'Whether AI answers change how people use, and click on, search.'],
    guidance: {
      next: { period: '2026 and 2027', said: 'Alphabet does not forecast revenue. It does forecast spending: $195 to $205 billion in 2026, unchanged, and significantly more in 2027.' },
      note: 'With no revenue forecast there is nothing to hit or miss. Investors compare its results with analysts’ estimates. This quarter, cloud was well ahead and advertising was slightly short.',
    },
    changes: [
      { topic: 'Signed contracts', before: '$158 billion a year ago', now: '$568 billion, nearly all for cloud. It expects just over half within two years.' },
      { topic: 'Cloud operating margin', before: '23.7% a year ago', now: '36.2%.' },
      { topic: 'Long-term debt', before: '$21.6 billion a year ago', now: '$125.1 billion, to help pay for data centers.' },
    ],
    related: [
      { id: 'ANT', how: 'Google is an investor, and rents it huge amounts of computing.' }, { id: 'AVGO', how: 'Co-designs its TPU chips.' }, { id: 'SPCX', how: 'It owns a stake, and rents computing from it.' },
      { id: 'MSFT', how: 'Rival in cloud and AI.' }, { id: 'openai', how: 'ChatGPT is the biggest threat to Search.' }, { id: 'CEG', how: 'Signed long-term deals for its nuclear power.' },
    ],
  },
  AMZN: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1018724/000101872426000038/amzn-20261029.htm'),
    business: 'The largest online store in most of the West and, through AWS, the largest cloud company. AWS earns most of its profit.',
    summary: [
      'Sales rose 12% to $201.9 billion and operating profit rose 61% to $28.1 billion. AWS grew 39%, its fastest in nearly five years.',
      'The stock still dropped more than 7% after hours. Amazon said it will spend “meaningfully more” in 2027 than this year’s $220 billion, which worried investors.',
    ],
    drivers: ['AI work pushed AWS to $46 billion, with 38.7 cents of each dollar kept as operating profit.', 'Store sales look slow because Prime Day fell in the previous quarter this year.'],
    meaning: ['It says AWS can grow more than 40% in both 2027 and 2028. That is why it is willing to spend this much.', 'The cost is cash. Over the past year it spent $42 billion more than it brought in.'],
    watch: ['Borrowing, which has more than tripled in a year.', 'Holiday sales.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Sales of $240 to $247 billion and operating profit of $28.5 to $33.5 billion.' },
      past: [
        { period: 'Jul–Sep 2026 sales', said: '$197 to $202 billion', actual: '$201.9 billion', result: 'met', why: 'At the top of the range, though analysts had hoped for a bit more.', links: [{ title: 'Constellation: AWS surges, spending stings', url: 'https://www.constellationr.com/insights/news/aws-q3-revenue-growth-surges-39-capex-stings-amazons-cash-flow' }] },
        { period: 'Jul–Sep 2026 operating profit', said: '$22.5 to $26.5 billion', actual: '$28.1 billion', result: 'beat', why: 'AWS grew faster and was more profitable than planned.' },
      ],
    },
    changes: [
      { topic: 'Quarterly spending on equipment', before: '$35.1 billion a year ago', now: '$77.3 billion.' },
      { topic: 'Long-term debt', before: '$50.7 billion a year ago', now: '$173.1 billion.' },
      { topic: 'AWS growth', before: 'About 20% a year ago', now: '39%.' },
    ],
    related: [
      { id: 'ANT', how: 'Amazon is a major investor, and Anthropic is a major AWS customer.' }, { id: 'MSFT', how: 'Its closest cloud rival.' }, { id: 'GOOGL', how: 'The fastest growing of the three big clouds.' },
      { id: 'MRVL', how: 'Helps build its Trainium AI chips.' }, { id: 'VST', how: 'Sells it nuclear power from Texas.' }, { id: 'CEG', how: 'Signed a 20-year power deal with it.' },
    ],
  },
  META: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: 'https://investor.atmeta.com/investor-news/press-release-details/2026/Meta-Reports-Third-Quarter-2026-Results/default.aspx',
    business: 'Owns Facebook, Instagram and WhatsApp. Almost all its money comes from ads, and it is spending that money on AI.',
    summary: [
      'Revenue rose 26% to $64.6 billion, above the top of its forecast.',
      'Operating profit fell 37% to $13.0 billion, for one reason: a $9.9 billion charge to settle lawsuits from 52 attorneys general over teen mental health. Without it, profit would have grown.',
    ],
    drivers: ['AI is choosing better ads and posts, which keeps people on its apps and raises ad prices.', 'It spent $34.9 billion on data centers and equipment.', 'Spending ran $2.1 billion ahead of the cash it brought in.'],
    meaning: ['Unlike Amazon, Microsoft and Google, it has no cloud business to rent out spare capacity. The bet has to pay off in its own apps.', 'The settlement removes a large legal worry, at a high price.'],
    watch: ['2027 spending. It plans to keep investing “aggressively”.', 'Losses in its headset and glasses unit, which it expects to narrow to about $15 billion next year.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Revenue of $73 to $76 billion. Full-year spending on equipment of $135 to $145 billion.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Revenue of $61 to $64 billion', actual: '$64.6 billion', result: 'beat', why: 'Advertising was stronger than planned.', links: [{ title: 'Investing Live: results and the legal charge', url: 'https://investinglive.com/stocks/meta-q3-beats-on-revenue-and-eps-as-9-9b-legal-charge-lifts-full-year-expense-outlook/' }] }],
    },
    changes: [
      { topic: 'Full-year spending on equipment', before: '$130 to $145 billion', now: '$135 to $145 billion. The low end moved up.' },
      { topic: 'Long-term debt', before: '$28.8 billion a year ago', now: '$80.9 billion.' },
      { topic: 'Teen safety lawsuits', before: 'Unresolved, and a warning in its reports', now: 'Settled with the states for $9.9 billion.' },
    ],
    related: [
      { id: 'NVDA', how: 'One of its largest chip suppliers.' }, { id: 'AVGO', how: 'Helps design its own AI chips.' }, { id: 'AMD', how: 'Also supplies it with AI chips.' },
      { id: 'GOOGL', how: 'Its main rival for ad money.' }, { id: 'VST', how: 'Supplies nuclear power for its data centers.' }, { id: 'CRWV', how: 'Rents it AI computing.' },
    ],
  },
  ORCL: {
    quarter: 'June to August 2026', covers: '2026-08-31', source: 'https://www.oracle.com/news/announcement/q1fy27-earnings-release-2026-09-10/',
    business: 'A database company turned AI landlord: it builds giant data centers and rents them to AI labs, OpenAI above all.',
    summary: [
      'Revenue rose 30% to $19.3 billion. Its cloud infrastructure business more than doubled to $7.4 billion.',
      'It has $664 billion of signed contracts waiting to be delivered. The hard part is paying for the data centers: it ran $5 billion short on cash in the quarter and sold $20 billion of new stock.',
    ],
    drivers: ['More of the AI data centers it is building came online.', 'It signed over $30 billion of new AI contracts in the quarter.'],
    meaning: ['The business depends on customers such as OpenAI being able to pay for what they have ordered, years from now.', 'Selling new stock raises cash but gives each existing share a smaller slice.'],
    watch: ['Its next results, due any day. The last ones are three months old.', 'Debt, and whether projects finish on time.'],
    guidance: {
      next: { period: 'September to November 2026', said: 'Revenue growth of 30% to 34%, with cloud up 65% to 71%. At least $90 billion in revenue for the full fiscal year.' },
      past: [{ period: 'Jun–Aug 2026', said: 'Revenue growth of 27% to 29%', actual: '30%', result: 'beat', why: 'Cloud infrastructure grew 121% as new capacity opened.', links: [{ title: 'Oracle’s results release', url: 'https://www.oracle.com/news/announcement/q1fy27-earnings-release-2026-09-10/' }] }],
    },
    changes: [
      { topic: 'Signed contracts', before: '$455 billion a year ago', now: '$664 billion.' },
      { topic: 'Quarterly spending on equipment', before: '$8.5 billion a year ago', now: '$28.5 billion.' },
      { topic: 'Paid in advance by customers', before: '$15.4 billion in May', now: '$30.8 billion. Customers paid far more up front.' },
    ],
    related: [
      { id: 'openai', how: 'By far its largest contract.' }, { id: 'NVDA', how: 'Supplies the chips it rents out.' }, { id: 'CRWV', how: 'Rival AI landlord with similar debt questions.' }, { id: 'MSFT', how: 'Runs Oracle databases inside Azure; also a rival.' },
    ],
  },
  CRWV: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1769628/000176962826000461/crwv-20261110.htm'),
    business: 'Buys AI chips with borrowed money and rents them to labs and tech giants. The best known “neocloud”.',
    summary: [
      'Revenue rose 168% to $3.66 billion, above its forecast, and it raised its outlook for the year.',
      'It still lost $0.71 billion, mainly because of interest on its debt. It also spent $14.5 billion on equipment, more than it had planned.',
    ],
    drivers: ['Every chip it installs is already spoken for, and rental prices have held up.', 'Interest is the problem: it made a small operating profit, and interest turned that into a large loss.'],
    meaning: ['It is the purest bet on AI demand, and on lenders staying confident. Trouble at one such company spreads to the rest.', 'This happened in December. Nscale, a similar company, paused a $45 billion project because it could not line up financing, and CoreWeave’s stock fell with it.'],
    watch: ['About $11 billion of payments due next year, on roughly $47.5 billion of debt.', 'NVIDIA’s reported plan to keep ownership of some systems and rent them out.'],
    guidance: {
      next: { period: 'All of 2026', said: 'Revenue of $13.0 to $13.3 billion, raised from $12.4 to $13.2 billion. It expects to leave 2026 on pace for $20 to $21 billion a year.' },
      past: [
        { period: 'Jul–Sep 2026 revenue', said: '$3.45 to $3.60 billion', actual: '$3.66 billion', result: 'beat', why: 'Demand stayed ahead of supply, and rental prices held up.', links: [{ title: 'SiliconANGLE: beat and raised forecast', url: 'https://siliconangle.com/2026/11/10/coreweave-arrests-stock-slide-after-posting-a-strong-earnings-beat-and-raising-its-full-year-guidance/' }, { title: 'Why the stock is falling in December', url: 'https://www.investing.com/news/stock-market-news/why-is-coreweave-stock-sliding-today-93CH-5082294' }] },
      ],
    },
    changes: [
      { topic: 'Signed contracts', before: '$50 billion a year ago', now: '$132 billion.' },
      { topic: 'Net loss', before: '$0.11 billion a year ago', now: '$0.71 billion, mostly from interest.' },
      { topic: 'Gross margin', before: '73% a year ago', now: '67.7%.' },
    ],
    related: [
      { id: 'NVDA', how: 'Supplier, investor and occasional customer.' }, { id: 'MSFT', how: 'Historically its largest customer.' }, { id: 'openai', how: 'Has signed multi-billion dollar contracts with it.' },
      { id: 'META', how: 'A large customer.' }, { id: 'DELL', how: 'Builds many of its servers.' }, { id: 'ORCL', how: 'A bigger rival with a similar model.' },
    ],
  },
  ANET: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1596532/000159653226000252/anet-20261103.htm'),
    business: 'Makes the high-speed switches that connect thousands of servers and AI chips inside data centers.',
    summary: [
      'Revenue rose 58.5% to $3.66 billion, its fastest growth since it went public and well above its $3.3 billion forecast.',
      'It is also one of the most profitable hardware companies, keeping about 45 cents of every dollar as operating profit.',
    ],
    drivers: ['AI clusters need far more networking than ordinary data centers.', 'Its largest customers, mainly Microsoft and Meta, kept expanding.'],
    meaning: ['Open Ethernet networking is holding its own against NVIDIA’s in-house networking.', 'A handful of customers provide a large share of its sales, so one cutback would hurt.'],
    watch: ['Parts shortages and tariffs, which it lists as risks.', 'Inventory, which is rising.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Revenue of $3.9 to $4.0 billion.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Revenue of about $3.3 billion', actual: '$3.66 billion', result: 'beat', why: 'Orders for AI networking were larger and came sooner than planned.', links: [{ title: 'Arista’s call transcript, Fortune', url: 'https://fortune.com/company/arista-networks/earnings/q3-2026/' }] }],
    },
    changes: [
      { topic: 'Inventory', before: '$2.2 billion a year ago', now: '$3.2 billion.' },
      { topic: 'Billed but not yet counted as revenue', before: '$4.7 billion a year ago', now: '$6.8 billion. This becomes revenue once customers accept the equipment.' },
      { topic: 'Gross margin', before: '64.6% a year ago', now: '63.6%. Big customers get better prices.' },
    ],
    related: [
      { id: 'MSFT', how: 'One of its two largest customers.' }, { id: 'META', how: 'The other.' }, { id: 'NVDA', how: 'Sells competing AI networking.' }, { id: 'AVGO', how: 'Supplies the chips inside its switches.' },
    ],
  },
  VRT: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1674101/000162828026067707/vrt-20261028.htm'),
    business: 'Makes the power and cooling equipment that keeps data centers running, including liquid cooling for hot AI chips.',
    summary: [
      'Sales rose 61% to $4.31 billion, far above its forecast of about $3.75 billion. New orders more than doubled from a year earlier.',
      'It raised its targets for the year, and the stock jumped about 15%.',
    ],
    drivers: ['AI chips run so hot that air cooling is no longer enough, which favors its liquid cooling.', 'Orders booked earlier in the year turned into shipments faster than expected.'],
    meaning: ['Construction is real and happening now. Cooling and power gear is ordered only once a project goes ahead.', 'Orders usually lead sales by several months, so doubled orders point to a strong 2027.'],
    watch: ['Project delays at customers who run short of financing or electricity.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Sales of about $4.4 billion. For the full year, $14.45 to $14.85 billion, up from $13.8 to $14.2 billion.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Sales of $3.65 to $3.85 billion', actual: '$4.31 billion', result: 'beat', why: 'Its factories shipped AI data center orders faster than planned.', links: [{ title: 'DatacenterDynamics: results and shares', url: 'https://datacenterdynamics.com/en/news/vertiv-shares-jump-14-percent-as-data-center-earnings-beat-expectations' }] }],
    },
    changes: [
      { topic: 'Sales growth', before: '24% the quarter before', now: '61%.' },
      { topic: 'Inventory', before: '$1.4 billion a year ago', now: '$3.3 billion.' },
      { topic: 'Deposits from customers', before: '$1.1 billion a year ago', now: '$4.1 billion.' },
    ],
    related: [
      { id: 'NVDA', how: 'Works with Vertiv so its systems can be cooled and powered.' }, { id: 'SMCI', how: 'Competes in liquid-cooled racks.' }, { id: 'DELL', how: 'Its servers often sit beside Vertiv equipment.' }, { id: 'CRWV', how: 'The kind of data center builder that buys its gear.' },
    ],
  },
  SMCI: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('0001375365/000137536526000026/exhibit991_20260930.htm'),
    business: 'Builds AI servers quickly and cheaply, often as complete liquid-cooled racks.',
    summary: [
      'Sales quadrupled to $19.95 billion, far above the $14.5 to $15.5 billion it had first forecast.',
      'It keeps only about 13 cents of each dollar after making the product, so it needs huge volumes to earn a decent profit.',
    ],
    drivers: ['Very large AI customers bought far more than planned.', 'It warned in October that results would be better than planned, so part of the surprise was already known.'],
    meaning: ['AI servers are a high-volume, low-margin business. The chip maker keeps most of the profit.', 'Sales can swing by billions depending on when a few customers accept their orders.'],
    watch: ['Margins, which it expects to fall to about 12% for the year.', 'Its reliance on a small number of customers.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Sales of $19.5 to $21.5 billion. For the fiscal year, $72 to $82 billion, up from $65 to $72 billion.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Sales of $14.5 to $15.5 billion', actual: '$19.95 billion', result: 'beat', why: 'Very large AI customers bought far more than planned. It had already warned of this in October.', links: [{ title: 'Supermicro’s prepared remarks', url: 'https://s204.q4cdn.com/707617056/files/content_files/FQ127-Prepared-Remarks.pdf' }] }],
    },
    changes: [
      { topic: 'Gross margin', before: '9.3% a year ago, then 17.5% the quarter before', now: '12.7%. It swings a lot from quarter to quarter.' },
      { topic: 'Inventory', before: '$5.7 billion a year ago', now: '$15.1 billion.' },
      { topic: 'Signed orders', before: '$1.0 billion a year ago', now: '$5.7 billion.' },
    ],
    related: [
      { id: 'NVDA', how: 'Supplies the chips that make up most of a server’s cost.' }, { id: 'DELL', how: 'Its largest rival in AI servers.' }, { id: 'AMD', how: 'Also supplies chips for its servers.' }, { id: 'VRT', how: 'Sells competing cooling equipment.' },
    ],
  },
  DELL: {
    quarter: 'August to October 2026', covers: '2026-10-30', source: sec('0001571996/000157199626000050/exhibit991earnings8kq3fy27.htm'),
    business: 'Best known for PCs, but now one of the biggest builders of AI servers.',
    summary: [
      'Revenue doubled to $54.9 billion, well above its $49 billion forecast. AI servers brought in $22 billion, almost four times a year ago.',
      'The December drop is about the future, not these results. Nscale, reported to be the largest customer in Dell’s 2027 orders, paused a $45 billion data center because it could not secure financing.',
    ],
    drivers: ['It took $60.2 billion of new AI server orders in three months.', 'Ordinary servers also sold well, and more profitably than AI ones.', 'PCs were softer, as higher memory prices pushed up what buyers pay.'],
    meaning: ['Dell shows both sides of the boom: record orders, and real questions about whether every customer can pay.', 'A Jefferies analyst estimated the Nscale pause could put about 12% of the revenue expected for its next fiscal year at risk.'],
    watch: ['Whether Nscale finds the money, or other customers take its place. On its November call, Dell said no customers had rescheduled.', 'Inventory, which has quadrupled in a year.'],
    guidance: {
      next: { period: 'November 2026 to January 2027', said: 'Revenue of about $56.3 billion. For the fiscal year, $202 billion, up from $192 billion, including $78 billion from AI servers.' },
      past: [{ period: 'Aug–Oct 2026', said: 'Revenue of $49.0 billion ±$0.5 billion', actual: '$54.9 billion', result: 'beat', why: 'AI servers shipped faster than planned, and ordinary servers were strong too.', links: [{ title: 'The Next Platform: Dell is making money on AI', url: 'https://www.nextplatform.com/compute/2026-11-25/dell-is-finally-making-money-on-genai-as-traditional-servers-boom/5312184' }, { title: 'CoreWeave, Nebius and Iren fall after Nscale pause', url: 'https://parameter.io/coreweave-nebius-and-iren-stocks-fall-after-nscale-pauses-data-center-work/' }] }],
    },
    changes: [
      { topic: 'AI server orders waiting', before: '$95 billion in July', now: '$132.3 billion.' },
      { topic: 'Inventory', before: '$7.0 billion a year ago', now: '$29.4 billion.' },
      { topic: 'Full-year revenue forecast', before: '$167 billion, then $192 billion', now: '$202 billion.' },
    ],
    related: [
      { id: 'NVDA', how: 'Supplies the AI chips in its servers.' }, { id: 'SMCI', how: 'Its closest rival in AI servers.' }, { id: 'CRWV', how: 'A large customer.' }, { id: 'SPCX', how: 'Its xAI unit buys Dell AI servers.' }, { id: 'MU', how: 'Memory prices drive Dell’s costs.' },
    ],
  },
  VST: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1692819/000169281926000023/vistra-20261106.htm'),
    business: 'Produces electricity from gas, nuclear and other plants, mostly in Texas and the eastern US, and sells it to homes, businesses and data centers.',
    summary: [
      'Revenue was about $6.3 billion, up from $5.0 billion, and profit rose to $1.14 billion from $0.65 billion.',
      'Analysts had expected more revenue, but for a power producer, profit matters more. Its preferred profit measure rose 50% to a record $2.4 billion.',
    ],
    drivers: ['Higher electricity prices, partly because data centers need so much.', 'Power plants it bought over the past year added to results.'],
    meaning: ['AI needs electricity around the clock, so owners of existing plants can sign long contracts at good prices.', 'It has deals with Amazon and Meta for nuclear power.'],
    watch: ['Whether it signs a buyer for the rest of its Comanche Peak nuclear plant.', 'Politics. Rising power bills are making data centers unpopular in some states.'],
    guidance: {
      next: { period: 'All of 2026 and 2027', said: 'Adjusted EBITDA (profit before interest, taxes and wear on equipment) of $7.1 to $7.5 billion for 2026, and $7.7 to $8.5 billion for 2027.' },
      note: 'Vistra forecasts profit and not revenue, because revenue swings with fuel prices. It is on track: it narrowed the 2026 range in November, and the middle of it is now higher than at the start of the year.',
    },
    changes: [
      { topic: 'Debt', before: '$16.0 billion a year ago', now: '$21.2 billion, used to buy power plants.' },
      { topic: 'Signed long-term sales', before: '$3.6 billion a year ago', now: '$7.9 billion.' },
      { topic: '2027 outlook', before: 'Not given', now: '$7.7 to $8.5 billion.' },
    ],
    related: [
      { id: 'CEG', how: 'Its closest peer, and the largest US nuclear operator.' }, { id: 'AMZN', how: 'Buys nuclear power from it in Texas.' }, { id: 'META', how: 'Signed a long-term nuclear power deal.' }, { id: 'VRT', how: 'Also sells into the data center power buildout.' },
    ],
  },
  CEG: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('0001868275/000186827526000116/ceg-20261109991.htm'),
    business: 'Runs the largest fleet of nuclear plants in the US and, since buying Calpine, a large fleet of gas plants too.',
    summary: [
      'Adjusted profit was $5.06 a share, up from $3.04 a year earlier and well above expectations.',
      'It raised its outlook for the year again and signed several long power deals with Google and Amazon.',
    ],
    drivers: ['Buying Calpine added a large gas business.', 'Higher power prices lifted results across its plants.', 'Higher interest costs took back some of the gain.'],
    meaning: ['Tech companies want steady power without emissions, and nuclear is one of few ways to get it. Constellation owns the most.', 'Twenty-year contracts make its income far more predictable than it used to be.'],
    watch: ['The restart of the Crane nuclear plant for Microsoft.', 'Regulators’ views on data centers connecting directly to power plants.'],
    guidance: {
      next: { period: 'All of 2026', said: 'Adjusted profit of $12.50 to $12.80 a share, up from $11.50 to $12.50.' },
      note: 'Constellation forecasts profit per share, not revenue. It is running ahead of plan: the bottom of the new range equals the top of the old one, thanks to power prices and Calpine.',
    },
    changes: [
      { topic: 'Signed long-term sales', before: '$0.9 billion in June 2025', now: '$11.9 billion in June 2026.' },
      { topic: 'Long-term debt', before: '$7.3 billion in June 2025', now: '$19.1 billion in June 2026, after buying Calpine.' },
      { topic: 'Power deals', before: 'Microsoft and Meta', now: 'Also Amazon (690 megawatts) and Google (nuclear upgrades plus a 2,700 megawatt agreement).' },
    ],
    related: [
      { id: 'MSFT', how: 'Will buy all the power from the restarted Crane plant.' }, { id: 'GOOGL', how: 'Signed 15 and 20-year power deals.' }, { id: 'AMZN', how: 'Signed a 20-year deal tied to Calvert Cliffs.' }, { id: 'META', how: 'Buys power from its Clinton nuclear plant.' }, { id: 'VST', how: 'Its closest peer.' },
    ],
  },
  PLTR: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('0001321655/000132165526000045/a2026q3ex991pressrelease.htm'),
    business: 'Sells software that pulls an organization’s data together and puts AI to work on it. Started with the military and spy agencies, now growing fastest with companies.',
    summary: [
      'Revenue nearly doubled to $2.31 billion. For the first time, sales to US companies ($984 million) passed sales to the US government ($953 million).',
      'It kept almost half of its revenue as profit, which is rare for a company growing this fast.',
    ],
    drivers: ['US business customers grew 148% as companies moved from testing AI to using it.', 'Government work kept growing too.'],
    meaning: ['It is the clearest proof that companies will pay for AI software, not only for chips.', 'The share price assumes years of growth like this, so even a small slowdown can hurt.'],
    watch: ['The value of new contracts with companies, which grew only 17%, far slower than revenue. That can be an early sign of slower growth.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Revenue of about $2.65 billion. For the year, about $8.53 billion, up from $8.15 billion.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Revenue of $2.160 to $2.164 billion', actual: '$2.313 billion', result: 'beat', why: 'US companies signed up and expanded faster than forecast.', links: [{ title: 'SiliconANGLE: commercial passes government', url: 'https://siliconangle.com/2026/11/02/palantir-beats-q3-forecasts-as-us-commercial-revenue-overtakes-government-for-first-time/' }] }],
    },
    changes: [
      { topic: 'Biggest source of revenue', before: 'US government', now: 'US companies.' },
      { topic: 'Signed contracts', before: '$4.9 billion in June', now: '$4.9 billion. Flat for the quarter, up from $2.6 billion a year ago.' },
      { topic: 'Net income', before: '$0.48 billion a year ago', now: '$1.13 billion.' },
    ],
    related: [
      { id: 'SNOW', how: 'Partner whose customers often use both; also competes for data budgets.' }, { id: 'NVDA', how: 'They sell AI systems together.' }, { id: 'MSFT', how: 'Hosts Palantir for government customers.' }, { id: 'databricks', how: 'Partner and rival in data software.' },
    ],
  },
  NOW: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1373715/000137371526000092/erq3fy26-8xk.htm'),
    business: 'Sells software that runs the internal plumbing of large companies: IT requests, HR, security and, increasingly, AI agents.',
    summary: [
      'Subscription revenue was $3.99 billion, up about 20% and just above its forecast.',
      'The stock fell sharply anyway. The beat was small, and profit fell to $0.28 billion from $0.50 billion as it absorbed the purchase of Armis, a security company.',
    ],
    drivers: ['Large customers kept renewing and adding AI features.', 'The cost of acquisitions, and of running AI, cut into gross margin.'],
    meaning: ['Investors worry that AI agents could replace some of the software companies buy today. The whole sector trades on that fear, even when results are fine.', 'ServiceNow’s answer is to be the control center that manages those agents.'],
    watch: ['Gross margin, down to 70.5% from 77.3% in a year.', 'Whether AI features bring in new money or only protect existing sales.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Subscription revenue of $4.245 to $4.255 billion, about 23% growth.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Subscription revenue of $3.975 to $3.980 billion', actual: '$3.988 billion', result: 'beat', why: 'A narrow beat. Some US government revenue had already landed in the quarter before.', links: [{ title: 'Constellation: mixed quarter', url: 'https://www.constellationr.com/insights/news/servicenow-q3-mixed-strong-control-tower-demand' }] }],
    },
    changes: [
      { topic: 'Debt', before: '$1.5 billion in December 2025', now: '$5.4 billion, to pay for acquisitions.' },
      { topic: 'Signed contracts', before: '$24.3 billion a year ago', now: '$29.7 billion.' },
      { topic: 'Gross margin', before: '77.3% a year ago', now: '70.5%.' },
    ],
    related: [
      { id: 'CRM', how: 'Rival: both want to be where companies manage AI agents.' }, { id: 'MSFT', how: 'Partner and rival in workplace AI.' }, { id: 'ANT', how: 'Its Claude models power some ServiceNow features.' }, { id: 'DDOG', how: 'Sells neighboring tools to IT teams.' },
    ],
  },
  CRM: {
    quarter: 'August to October 2026', covers: '2026-10-31', source: 'https://www.salesforce.com/news/press-releases/2026/12/02/fy27-q3-earnings/',
    business: 'The largest maker of software for sales and customer service teams. Owns Slack, and is pushing AI agents called Agentforce.',
    summary: [
      'Revenue rose 13% to $11.63 billion, above its forecast.',
      'The stock fell about 10% because the next quarter’s forecast was below what analysts wanted. Salesforce blamed a stronger dollar, which shrinks foreign sales once they are converted.',
    ],
    drivers: ['About four points of the growth came from buying Informatica, not from selling more.', 'Bookings for AI products rose 180%, from a small base.', 'It borrowed heavily to buy back $25 billion of its own stock, which spreads profit over fewer shares.'],
    meaning: ['Underneath the acquisition, growth is in the high single digits. It needs AI agents to bring back faster growth.', 'It is a test case for whether AI helps or hurts established software companies.'],
    watch: ['Growth without acquisitions.', 'Debt, after borrowing to buy back $25 billion of stock.'],
    guidance: {
      next: { period: 'November 2026 to January 2027', said: 'Revenue of $12.14 to $12.29 billion, up 8% to 10%.' },
      past: [{ period: 'Aug–Oct 2026', said: 'Revenue of $11.42 to $11.50 billion', actual: '$11.63 billion', result: 'beat', why: 'New AI product bookings rose 180% from a year earlier.', links: [{ title: 'Constellation: strong quarter, dollar hurts outlook', url: 'https://www.constellationr.com/insights/news/salesforce-delivers-strong-q3-q4-outlook-hit-strong-us-dollar' }] }],
    },
    changes: [
      { topic: 'Long-term debt', before: '$8.4 billion a year ago', now: '$39.3 billion.' },
      { topic: 'Signed contracts', before: '$72.4 billion in January', now: '$65.3 billion. It usually dips during the year and refills in winter, but it is up 10% from a year ago.' },
      { topic: 'Full-year revenue forecast', before: '$46.1 to $46.4 billion', now: '$46.25 to $46.4 billion.' },
    ],
    related: [
      { id: 'NOW', how: 'Rival in AI agents for business.' }, { id: 'MSFT', how: 'Competes in sales software and workplace chat.' }, { id: 'ANT', how: 'Salesforce is an investor, and uses its models.' }, { id: 'SNOW', how: 'Partner for customer data, with some overlap.' },
    ],
  },
  SNOW: {
    quarter: 'August to October 2026', covers: '2026-10-31', source: sec('1640147/000164014726000046/snow-20261202.htm'),
    business: 'Stores and analyzes companies’ data in the cloud. Customers pay for what they use, so its sales follow activity closely.',
    summary: [
      'Product revenue rose 45% to $1.68 billion, up from 29% growth a year ago and well above its forecast. The stock jumped.',
      'It still loses money under standard accounting ($0.23 billion), largely because it pays staff heavily in stock.',
    ],
    drivers: ['Companies need tidy data before they can use AI, which brings more of it to Snowflake.', 'Existing customers spent 29% more than a year ago.'],
    meaning: ['AI is speeding it up, not replacing it. That sets it apart from many software companies.', 'Because it bills by use, a slowdown at customers would show up quickly.'],
    watch: ['Competition from Databricks.', 'Running AI features costs more. Gross margin slipped to 65.9%.'],
    guidance: {
      next: { period: 'November 2026 to January 2027', said: 'Product revenue of $1.719 to $1.724 billion, up 40% to 41%. For the year, $6.23 billion, up from $6.07 billion.' },
      past: [
        { period: 'Aug–Oct 2026', said: 'Product revenue of $1.588 to $1.593 billion', actual: 'About $1.68 billion', result: 'beat', why: 'Customers used its data and AI products more than planned. Its customers pay by use, so this shows up right away.', links: [{ title: 'IT Brief: AI products drive growth', url: 'https://itbrief.com.au/story/snowflake-raises-outlook-as-ai-products-drive-growth' }] },
      ],
    },
    changes: [
      { topic: 'Spending by existing customers (net retention)', before: '126% the quarter before', now: '129%.' },
      { topic: 'Product revenue growth', before: '37% the quarter before', now: '45%.' },
      { topic: 'Signed contracts', before: '$7.9 billion a year ago', now: '$9.6 billion.' },
    ],
    related: [
      { id: 'databricks', how: 'Its fiercest rival, still private.' }, { id: 'AMZN', how: 'Most Snowflake customers run on AWS.' }, { id: 'ANT', how: 'Provides models inside Snowflake.' }, { id: 'PLTR', how: 'Partner, and a rival for the same budgets.' },
    ],
  },
  ADBE: {
    quarter: 'September to November 2026', covers: '2026-11-27', source: sec('796343/000079634326000177/adbe-20261209.htm'),
    business: 'Makes Photoshop, Premiere and Acrobat, sold by subscription, along with its Firefly AI tools.',
    summary: [
      'Revenue rose about 11% to $6.87 billion, slightly above its forecast.',
      'The outlook disappointed. Adobe expects yearly subscriptions to grow only about 3% next year, down from 9.5%, and the stock fell about 6%.',
    ],
    drivers: ['Existing subscribers stayed, but it signed up fewer new ones than it wanted.', 'Products built around AI are growing quickly but are still small, at over $450 million for the year.'],
    meaning: ['Adobe is the example people point to when they ask whether AI will replace software. If anyone can create images by typing, fewer may need Photoshop.', 'It is still very profitable, with a gross margin near 89%, so it has time to adapt.'],
    watch: ['New subscriber numbers.', 'Whether AI sales, with a target above $850 million next year, grow fast enough to matter.'],
    guidance: {
      next: { period: 'December 2026 to November 2027', said: 'Revenue of $27.9 to $28.1 billion. Analysts had expected about $29 billion.' },
      past: [
        { period: 'Sep–Nov 2026', said: 'Revenue of $6.80 to $6.85 billion', actual: '$6.87 billion', result: 'beat', why: 'Business customers kept paying.', links: [{ title: 'Constellation: AI worries persist', url: 'https://constellationr.com/insights/news/adobe-delivers-strong-q4-ai-worries-persist' }] },
        { period: 'Yearly subscriptions, end of 2026', said: 'Growth of 10.2%', actual: '9.5%', result: 'missed', why: 'It won fewer new customers, and large companies expanded less than it had planned.', links: [{ title: 'StockStory: customer growth softens', url: 'https://stockstory.org/us/stocks/nasdaq/adbe/news/earnings-call/adobe-q4-2026-deep-dive-ai-first-products-drive-growth-as-customer-acquisition-softens' }] },
      ],
    },
    changes: [
      { topic: 'Subscription growth', before: '9.5% this year', now: 'About 3% expected next year.' },
      { topic: 'Signed contracts', before: '$22.5 billion in November 2025', now: '$22.2 billion in August 2026. No growth.' },
      { topic: 'Debt', before: '$6.2 billion a year ago', now: '$4.8 billion in August 2026.' },
    ],
    related: [
      { id: 'GOOGL', how: 'Its image and video models compete with Firefly, and also run inside Adobe apps.' }, { id: 'openai', how: 'Image tools in ChatGPT compete with Adobe.' }, { id: 'MSFT', how: 'Partner for business customers, with rival design tools.' }, { id: 'CRM', how: 'Rival in marketing software.' },
    ],
  },
  DDOG: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1561550/000162828026069792/ddog-20261104.htm'),
    business: 'Software that watches over other software: it warns engineers when a website, app or AI system slows down or breaks.',
    summary: [
      'Revenue rose 35% to $1.20 billion, clearly above its forecast, and profit more than tripled.',
      'The stock fell about 16% anyway. It forecast no growth from this quarter to the next, because some of its biggest AI customers are renegotiating their contracts early.',
    ],
    drivers: ['AI companies use its tools heavily as they grow.', 'Customers spending over $100,000 a year rose 20% to about 4,860.'],
    meaning: ['Fast-growing AI customers can push for discounts or build their own tools. That is the risk of relying on them.', 'Its forecast counts only the minimum those customers must pay, so it may prove cautious.'],
    watch: ['The terms of those renewals.', 'Growth from ordinary companies, which is steadier.'],
    guidance: {
      next: { period: 'October to December 2026', said: 'Revenue of $1.19 to $1.20 billion, about 25% growth, down from 35%.' },
      past: [{ period: 'Jul–Sep 2026', said: 'Revenue of $1.135 to $1.145 billion', actual: '$1.20 billion', result: 'beat', why: 'Use by AI companies did not drop as much as it had allowed for.', links: [{ title: 'Motley Fool: why the stock dived', url: 'https://www.fool.com/investing/2026/11/04/why-datadog-stock-took-a-dive-today/' }, { title: 'StockStory: early renewals shape the outlook', url: 'https://stockstory.org/us/stocks/nasdaq/ddog/news/earnings-call/ddog-q3-2026-deep-dive-early-large-customer-renewals-and-ai-adoption-shape-outlook' }] }],
    },
    changes: [
      { topic: 'Signed contracts', before: '$2.8 billion a year ago', now: '$3.9 billion.' },
      { topic: 'Operating profit', before: 'A $6 million loss a year ago', now: '$75 million.' },
      { topic: 'Full-year revenue forecast', before: '$4.45 to $4.47 billion', now: '$4.515 to $4.525 billion.' },
    ],
    related: [
      { id: 'openai', how: 'Widely reported to be among its largest customers.' }, { id: 'AMZN', how: 'Partner, and a rival with its own monitoring tools.' }, { id: 'NOW', how: 'Sells neighboring tools to the same teams.' }, { id: 'SNOW', how: 'Similar business: customers pay for what they use.' },
    ],
  },
  TSLA: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1318605/000162828026066738/tsla-20261021.htm'),
    business: 'Makes electric cars and large batteries. It is betting its future on self-driving taxis and a humanoid robot called Optimus.',
    summary: [
      'Revenue was flat at $28.05 billion, and operating profit fell 56% to $0.72 billion. It kept under 3 cents of each dollar.',
      'The cars themselves earned slightly more. Profit fell because Tesla is spending much more on AI, robots and the Cybercab.',
    ],
    drivers: ['Research spending jumped 69% to $2.76 billion.', 'Selling pollution credits to other car makers, once nearly pure profit, fell 73% to $113 million.', 'Battery storage revenue fell 16%, partly because of tariff refunds to customers.'],
    meaning: ['The share price is about robotaxis and robots, not current car sales.', 'It is spending like an AI company while earning like a car company.'],
    watch: ['How quickly robotaxi service expands beyond Austin.', 'Optimus. Musk said customer deliveries should begin around the end of next year.'],
    guidance: {
      next: { period: '2026', said: 'Tesla gives no revenue or profit forecast. It offers goals for its products instead.' },
      note: 'There is nothing to hit or miss in dollars. Deliveries are the closest thing: 486,532 cars, down 2% from a year ago but more than the 462,000 or so analysts expected.',
    },
    changes: [
      { topic: 'Operating margin', before: '5.8% a year ago', now: '2.6%.' },
      { topic: 'Quarterly spending on equipment', before: '$2.3 billion a year ago', now: '$4.7 billion.' },
      { topic: 'Robotaxi', before: 'Modified Model Y cars', now: 'The purpose-built Cybercab has joined the Austin fleet.' },
    ],
    related: [
      { id: 'SPCX', how: 'Also run by Elon Musk. Tesla uses its Grok AI and holds a stake.' }, { id: 'NVDA', how: 'Supplies chips for training its self-driving system.' }, { id: 'GOOGL', how: 'Its sister company Waymo leads in robotaxis.' }, { id: 'TSM', how: 'Makes chips for its cars.' },
    ],
  },
  IBM: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('51143/000005114326000093/ibm-20261021.htm'),
    business: 'Sells software, consulting and mainframe computers to large organizations. Owns Red Hat and is a leader in quantum computing.',
    summary: [
      'Revenue rose 5% to $17.1 billion, with software up about 8%. It was a recovery after a bad summer.',
      'In July the stock fell 25% in one day when IBM warned that large deals had slipped and mainframe sales were weak.',
    ],
    drivers: ['Red Hat grew 11%.', 'Infrastructure, including mainframes, improved after a weak spring.'],
    meaning: ['Companies have shifted money toward AI hardware, leaving less for traditional projects like IBM’s.', 'One better quarter helps, but it is growing far more slowly than most companies here.'],
    watch: ['Whether delayed deals keep closing.', 'Consulting, where AI could do some of the work it bills for.'],
    guidance: {
      next: { period: 'All of 2026', said: 'Revenue growth of 4% to 5%, not counting currency changes. Free cash flow up by more than $1 billion.' },
      past: [{ period: 'Apr–Jun 2026', said: 'No quarterly forecast. Analysts expected about $17.9 billion', actual: '$17.2 billion, and it cut its outlook for the year', result: 'missed', why: 'The CEO said the company “did not adapt and move quickly enough” and many large deals did not close on time.', links: [{ title: 'Fast Company: why the stock collapsed', url: 'https://www.fastcompany.com/91573369/ibm-stock-price-collapses-ai-related-warning-why' }, { title: 'MarketWatch: outlook cut less than feared', url: 'https://www.morningstar.com/news/marketwatch/20260722429/ibm-just-cut-its-outlook-but-not-by-as-much-as-investors-feared' }] }],
    },
    changes: [
      { topic: 'Full-year outlook', before: 'Cut in July', now: 'Kept in October, with more cash expected.' },
      { topic: 'Revenue growth', before: '1% the quarter before', now: '5%.' },
      { topic: 'Signed contracts', before: '$64 billion a year ago', now: '$69 billion.' },
    ],
    related: [
      { id: 'MSFT', how: 'Rival in business AI and cloud; partner in consulting.' }, { id: 'ORCL', how: 'Long-time rival in business software.' }, { id: 'ANT', how: 'IBM builds its Claude models into some products.' }, { id: 'NOW', how: 'IBM consultants install its software.' },
    ],
  },
  ANT: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('2130357/000162828026074944/anthropicpbc-424b4.htm'),
    basis: 'press reports about its IPO prospectus, because it has not yet filed a quarterly report as a public company',
    business: 'Makes the Claude AI models, sold mostly to businesses and software developers. Listed on Nasdaq in November 2026.',
    summary: [
      'Revenue was about $17 billion in the quarter, up from $11.5 billion in the one before. In the first half of 2026 it was $16.3 billion, more than ten times a year earlier.',
      'Whether it is profitable depends on what is counted. Press reports describe an adjusted profit, while a summary of the prospectus shows an operating loss of $567 million for the quarter. Check the prospectus for the exact figures.',
    ],
    drivers: ['Businesses using Claude to write software and automate work.', 'Most of its costs are computing: it rents vast amounts of capacity.'],
    meaning: ['It is the first major AI lab anyone can buy shares in, so its reports will show what running one really costs.', 'A great deal of other companies’ growth depends on it: its spending is revenue for Google, Amazon, SpaceX and others.'],
    watch: ['Its first quarterly report as a public company, expected early next year.', 'Nscale’s paused West Virginia data center, which was tied to Anthropic.'],
    guidance: { note: 'Anthropic has not published a forecast. New public companies usually give their first one with their first results.' },
    changes: [
      { topic: 'Status', before: 'Private', now: 'Public since November 19, 2026, with regular reports required.' },
      { topic: 'Quarterly revenue', before: 'About $11.5 billion in April to June', now: 'About $17 billion in July to September.' },
    ],
    related: [
      { id: 'GOOGL', how: 'Investor, and supplier of computing.' }, { id: 'AMZN', how: 'Investor, and a main cloud provider.' }, { id: 'SPCX', how: 'Rents it computing, reported at $1.25 billion a month.' }, { id: 'openai', how: 'Its closest rival, still private.' }, { id: 'MSFT', how: 'Investor, and sells Claude on Azure.' }, { id: 'NVDA', how: 'Investor and chip supplier.' },
    ],
  },
  SPCX: {
    quarter: 'July to September 2026', covers: '2026-09-30', source: sec('1181412/000162828026066482/spcx-20261020.htm'),
    business: 'Launches rockets, runs the Starlink satellite internet service and, since merging with xAI, builds AI data centers and the Grok models.',
    summary: [
      'Revenue rose 161% to $14.6 billion, and it earned $4.4 billion after losing $1.1 billion a year earlier.',
      'AI is now its largest business, at $7.6 billion, ahead of Starlink at $5.2 billion. Most of that comes from renting computing to other AI companies, not from Grok.',
    ],
    drivers: ['Large contracts to rent AI computing to companies including Anthropic and Google.', 'Starlink reached 13.6 million home and business subscribers.', 'Starlink still earned most of the operating profit.'],
    meaning: ['A rocket company has become one of the largest AI landlords, competing with CoreWeave and Oracle.', 'It is paying for that with very heavy spending: $19.6 billion in one quarter, mostly on AI.'],
    watch: ['Spending of $35 to $40 billion in the current quarter.', 'How much of its AI revenue comes from a few customers.'],
    guidance: {
      next: { period: 'January to March 2027', said: 'Revenue of $33 to $37 billion. It also aims to be on pace for $100 billion a year by the end of December.' },
      note: 'SpaceX gave no formal forecast for July to September, so there was nothing to hit or miss. Revenue was well above the $12.7 billion analysts expected.',
    },
    changes: [
      { topic: 'AI revenue', before: '$2.6 billion the quarter before', now: '$7.6 billion.' },
      { topic: 'Quarterly spending on equipment', before: '$6.9 billion a year ago', now: '$19.6 billion.' },
      { topic: 'Net income', before: 'A $0.54 billion loss the quarter before', now: 'A $4.4 billion profit.' },
    ],
    related: [
      { id: 'ANT', how: 'A major customer for its AI computing.' }, { id: 'TSLA', how: 'Also run by Elon Musk, and works with xAI.' }, { id: 'GOOGL', how: 'Both an investor and a customer.' }, { id: 'CRWV', how: 'Rival in renting AI computing.' }, { id: 'NVDA', how: 'Supplies its AI chips.' },
    ],
  },
};

export const BRIEFS = Object.fromEntries(Object.entries(ALL).map(([ticker, brief]) => [ticker, { written: WRITTEN, ...brief }]));
