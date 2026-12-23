// The interactive price chart. Loaded only when a company page opens.
//   Wheel        zoom. Zooming out well past the oldest price calls onZoomedOut
//   (dragging past it calls onPastEdge)
//   Left drag    move through time
//   Right drag   measure the change between two points. Click or Esc clears it
import { AreaSeries, ColorType, createChart, CrosshairMode, LineStyle } from '../../vendor/lightweight-charts.mjs';
import { EDITION } from '../../config/edition.js';
import { h } from '../lib/dom.js';
import { direction, formatPct, formatPrice, pctChange } from '../lib/format.js';

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const seconds = (time) => (typeof time === 'string' ? Date.parse(time) / 1000 : time);
const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const minute = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });

export function priceChart(el, { onPastEdge = () => {}, onZoomedOut = () => {} } = {}) {
  const chart = createChart(el, {
    autoSize: true,
    // The library's logo needs an inline style, which the public version forbids. It links to TradingView in words.
    layout: { attributionLogo: !EDITION.store, background: { type: ColorType.Solid, color: css('--panel') }, textColor: css('--ink-3'), fontFamily: css('--mono'), fontSize: 10 },
    grid: { vertLines: { color: css('--raised') }, horzLines: { color: css('--raised') } },
    crosshair: { mode: CrosshairMode.Magnet, vertLine: { color: css('--line-strong'), labelBackgroundColor: css('--line-strong') }, horzLine: { color: css('--line-strong'), labelBackgroundColor: css('--line-strong') } },
    rightPriceScale: { borderColor: css('--line') },
    timeScale: { borderColor: css('--line'), rightOffset: 2, minBarSpacing: 0.2 },
    localization: { priceFormatter: formatPrice },
  });
  const series = chart.addSeries(AreaSeries, { lineWidth: 2, priceLineVisible: false });
  const scale = chart.timeScale();
  let points = [];
  let intraday = false;
  let baseline = null;

  // ---- Measuring between two points
  const band = h('div', { class: 'measure-band' });
  const label = h('div', { class: 'measure-label' });
  const dots = [h('i', { class: 'measure-dot' }), h('i', { class: 'measure-dot' })];
  const layer = h('div', { class: 'measure', hidden: true }, band, ...dots, label);
  el.append(layer);
  let ends = null; // [from, to] as positions in `points`
  let measuring = false;
  const nearest = (event) => {
    const at = scale.coordinateToLogical(event.clientX - el.getBoundingClientRect().left);
    return Math.max(0, Math.min(points.length - 1, Math.round(at ?? 0)));
  };
  function drawMeasure() {
    layer.hidden = !ends || ends[0] === ends[1];
    if (layer.hidden) return;
    const [a, b] = [...ends].sort((x, y) => x - y).map((i) => ({ ...points[i], x: scale.logicalToCoordinate(i), y: series.priceToCoordinate(points[i].value) }));
    const pct = pctChange(b.value, a.value);
    const tone = direction(pct);
    const name = (p) => (intraday ? minute : day).format(seconds(p.time) * 1000);
    layer.className = `measure ${tone}`;
    band.style.cssText = `left:${a.x}px;width:${b.x - a.x}px;bottom:${scale.height()}px`;
    [a, b].forEach((p, i) => { dots[i].style.cssText = `left:${p.x}px;top:${p.y}px`; });
    const diff = b.value - a.value;
    label.replaceChildren(h('b', {}, `${formatPct(pct)}  ${diff < 0 ? '−' : '+'}${formatPrice(Math.abs(diff))}`), h('span', {}, `${name(a)} to ${name(b)}`));
    const room = el.clientWidth - label.offsetWidth - 4;
    label.style.left = `${Math.max(4, Math.min(room, (a.x + b.x) / 2 - label.offsetWidth / 2))}px`;
  }
  const clear = () => { ends = null; measuring = false; drawMeasure(); };
  const down = (e) => {
    if (e.button !== 2) { if (ends) clear(); return; }
    if (!points.length) return;
    e.preventDefault();
    e.stopPropagation();
    measuring = true;
    ends = [nearest(e), nearest(e)];
    drawMeasure();
  };
  const move = (e) => { if (measuring) { ends[1] = nearest(e); drawMeasure(); } };
  const up = (e) => { if (e.button === 2) measuring = false; };
  const key = (e) => { if (e.key === 'Escape' && ends) { e.stopImmediatePropagation(); clear(); } };
  const menu = (e) => e.preventDefault();
  el.addEventListener('mousedown', down, true);
  el.addEventListener('contextmenu', menu);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  window.addEventListener('keydown', key, true);

  // ---- Moving past the oldest price
  const ZOOMED_OUT = 1.4; // showing this many times the range moves to the next one
  const SETTLE = 450;     // after that the wheel rests, so one long scroll takes one step at a time
  let armed = ''; // 'wheel' or 'drag', after the reader moves the chart and not when it is drawn
  let restUntil = 0;
  el.addEventListener('wheel', (e) => {
    if (Date.now() < restUntil) { e.preventDefault(); e.stopPropagation(); return; }
    armed = e.deltaY > 0 ? 'wheel' : '';
  }, { capture: true, passive: false });
  el.addEventListener('mousedown', () => { armed = 'drag'; });
  scale.subscribeVisibleLogicalRangeChange((range) => {
    drawMeasure();
    if (!armed || !range || points.length < 2) return;
    if (armed === 'wheel') {
      if (range.to - range.from < points.length * ZOOMED_OUT || range.from > 0) return;
      armed = '';
      onZoomedOut();
      return;
    }
    const empty = -range.from;
    if (empty < Math.max(2, (range.to - range.from) * 0.06)) return;
    armed = '';
    const perBar = (seconds(points.at(-1).time) - seconds(points[0].time)) / (points.length - 1);
    onPastEdge({ seconds: (range.to - range.from) * perBar, end: seconds(points.at(-1).time) + (range.to - points.length + 1) * perBar });
  });

  return {
    /** `view` is 'fit' to show everything, 'next' for the same after zooming out, { seconds, end } to keep a window of time, or nothing to leave the zoom alone. */
    draw(data, view) {
      if (view === 'next') restUntil = Date.now() + SETTLE;
      if (view) armed = ''; // placing a range is not the reader moving the chart
      const { base } = data;
      const changed = points[0]?.time !== data.points[0].time;
      ({ points, intraday } = { points: [...data.points], intraday: data.intraday });
      if (changed) clear();
      const color = css(points.at(-1).value >= (base ?? points[0].value) ? '--up' : '--down');
      series.applyOptions({ lineColor: color, topColor: 'transparent', bottomColor: 'transparent' });
      series.setData(points);
      if (baseline) series.removePriceLine(baseline);
      baseline = base > 0 ? series.createPriceLine({ price: base, color: css('--ink-3'), lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false }) : null;
      chart.applyOptions({ timeScale: { timeVisible: intraday, secondsVisible: false } });
      if (view === 'fit' || view === 'next') scale.fitContent();
      else if (view) {
        const at = (t) => { // a time as a position, counting past either end
          const i = points.findIndex((p) => seconds(p.time) >= t);
          if (i > 0) return i;
          const perBar = (seconds(points.at(-1).time) - seconds(points[0].time)) / Math.max(1, points.length - 1);
          return i === 0 ? (t - seconds(points[0].time)) / perBar : points.length - 1 + (t - seconds(points.at(-1).time)) / perBar;
        };
        scale.setVisibleLogicalRange({ from: at(view.end - view.seconds), to: at(view.end) });
      }
      drawMeasure();
    },
    /** Moves the last point to the live price. */
    tick(price) {
      const last = points.at(-1);
      if (!last || !(price > 0) || last.value === price) return;
      last.value = price;
      series.update({ ...last });
      drawMeasure();
    },
    destroy() {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      window.removeEventListener('keydown', key, true);
      chart.remove();
    },
  };
}
