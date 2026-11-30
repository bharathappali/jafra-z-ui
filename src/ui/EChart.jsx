import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import { setOpt, updateOpt } from '../views/shared.js';

function adaptAxes(option, key, width) {
  const raw = option[key];
  if (!raw) return null;
  const splitNumber = width < 400 ? 3 : width < 520 ? 4 : null;
  const axes = [].concat(raw);
  const adaptedAxes = axes.map((ax) => {
    if (!ax) return ax;
    const prevFormatter = ax.axisLabel?.formatter;
    const axisLabel = {
      ...(ax.axisLabel || {}),
      hideOverlap: true,
      interval: ax.axisLabel?.interval ?? 'auto',
    };
    const labels = ax.data;
    // F8: at phone widths, thin category ticks harder so lane names do not collide.
    if (width < 520 && Array.isArray(labels) && labels.length > 4) {
      const maxLabels = width < 400 ? 3 : 4;
      const step = Math.max(1, Math.ceil(labels.length / maxLabels));
      axisLabel.formatter = (v, i) => {
        if (typeof i === 'number' && i % step !== 0) return '';
        return typeof prevFormatter === 'function' ? prevFormatter(v, i) : v;
      };
      axisLabel.interval = 0;
      axisLabel.hideOverlap = true;
    } else if (typeof prevFormatter === 'function') {
      axisLabel.formatter = prevFormatter;
    }
    return {
      ...ax,
      ...(splitNumber != null ? { splitNumber: Math.min(ax.splitNumber ?? splitNumber, splitNumber) } : {}),
      axisLabel,
    };
  });
  return { adaptedAxes, isArray: Array.isArray(raw) };
}

export function adaptForWidth(option, width) {
  if (!option) return option;
  const next = { ...option };
  for (const key of ['xAxis', 'yAxis']) {
    const out = adaptAxes(option, key, width);
    if (!out) continue;
    if (out.isArray) next[key] = out.adaptedAxes;
    else next[key] = out.adaptedAxes[0];
  }
  return next;
}

export function EChart({
  option,
  live = false,
  height = 280,
  ariaLabel = 'Chart',
  onEvents,
  brush = false,
  className = '',
}) {
  const hostRef = useRef(null);
  const chartRef = useRef(null);
  const metaRef = useRef({});
  const eventsRef = useRef(onEvents);
  eventsRef.current = onEvents;
  const firstRef = useRef(true);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const chart = echarts.init(host, null, { renderer: 'svg' });
    chartRef.current = chart;
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(host);
    chart.on('click', (p) => eventsRef.current?.click?.(p));
    chart.on('brushEnd', (p) => eventsRef.current?.brushEnd?.(p));
    chart.on('datazoom', (p) => eventsRef.current?.datazoom?.(p));
    return () => {
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !option) return;
    const width = hostRef.current?.clientWidth || 800;
    const adapted = adaptForWidth({
      ...option,
      aria: { ...(option.aria || {}), enabled: true, decal: { show: false } },
      animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : option.animation,
    }, width);
    if (firstRef.current || !live) {
      metaRef.current = setOpt(chart, adapted) || {};
      firstRef.current = false;
    } else {
      updateOpt(chart, adapted, metaRef.current.kind);
    }
    if (brush && (metaRef.current.kind === 'ts' || adapted._meta?.kind === 'ts')) {
      chart.dispatchAction({
        type: 'takeGlobalCursor',
        key: 'brush',
        brushOption: { brushType: 'lineX', brushMode: 'single' },
      });
    }
  }, [option, live, brush]);

  return (
    <div
      ref={hostRef}
      className={`jz-echart ${className}`.trim()}
      role="img"
      aria-label={ariaLabel}
      style={{ width: '100%', height }}
    />
  );
}