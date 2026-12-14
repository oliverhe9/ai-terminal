// The public version has no price data, so these return nothing in the shapes the page expects.
// A licensed source could be added here. See providers/stocks.js.
export const CHART_RANGES = {};
export const fetchQuotes = async () => ({});
export const fetchBaselines = async () => ({});
export const fetchSession = async () => null;
export const fetchChart = async () => { throw new Error('No price data in this version'); };
