// The interactive price chart. Loaded only when a company page opens.
import { AreaSeries, ColorType, createChart, CrosshairMode, LineStyle } from '../../vendor/lightweight-charts.mjs';
import { formatPrice } from '../lib/format.js';

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function priceChart(el) {
  const chart = createChart(el, {
    autoSize: true,
    layout: { background: { type: ColorType.Solid, color: css('--panel') }, textColor: css('--ink-3'), fontFamily: css('--mono'), fontSize: 10 },
    grid: { vertLines: { color: css('--raised') }, horzLines: { color: css('--raised') } },
    crosshair: { mode: CrosshairMode.Magnet, vertLine: { color: css('--line-strong'), labelBackgroundColor: css('--line-strong') }, horzLine: { color: css('--line-strong'), labelBackgroundColor: css('--line-strong') } },
    rightPriceScale: { borderColor: css('--line') },
    timeScale: { borderColor: css('--line'), rightOffset: 2 },
    localization: { priceFormatter: formatPrice },
  });
  const series = chart.addSeries(AreaSeries, { lineWidth: 2, priceLineVisible: false });
  let baseline = null;
  return {
    /** `fit` resets zoom; leave it off for live updates so the view does not jump. */
    draw({ points, base, intraday }, fit) {
      const color = css(points.at(-1).value >= (base ?? points[0].value) ? '--up' : '--down');
      series.applyOptions({ lineColor: color, topColor: `${color}40`, bottomColor: `${color}00` });
      series.setData(points);
      if (baseline) series.removePriceLine(baseline);
      baseline = base > 0 ? series.createPriceLine({ price: base, color: css('--ink-3'), lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false }) : null;
      chart.applyOptions({ timeScale: { timeVisible: intraday, secondsVisible: false } });
      if (fit) chart.timeScale().fitContent();
    },
    destroy: () => chart.remove(),
  };
}
