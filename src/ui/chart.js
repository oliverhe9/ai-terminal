// The interactive price chart. Loaded only when a company page opens.
import { AreaSeries, ColorType, createChart, CrosshairMode, LineStyle } from '../../vendor/lightweight-charts.mjs';
import { formatPrice } from '../lib/format.js';

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function priceChart(el) {
  const chart = createChart(el, {
    autoSize: true,
    layout: { background: { type: ColorType.Solid, color: css('--panel') }, textColor: css('--text-dim'), fontFamily: css('--mono'), fontSize: 11 },
    grid: { vertLines: { color: css('--panel-head') }, horzLines: { color: css('--panel-head') } },
    crosshair: { mode: CrosshairMode.Magnet, vertLine: { color: css('--accent-dim'), labelBackgroundColor: css('--accent-dim') }, horzLine: { color: css('--accent-dim'), labelBackgroundColor: css('--accent-dim') } },
    rightPriceScale: { borderColor: css('--border') },
    timeScale: { borderColor: css('--border'), rightOffset: 2 },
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
      baseline = base > 0 ? series.createPriceLine({ price: base, color: css('--text-faint'), lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false }) : null;
      chart.applyOptions({ timeScale: { timeVisible: intraday, secondsVisible: false } });
      if (fit) chart.timeScale().fitContent();
    },
    destroy: () => chart.remove(),
  };
}
