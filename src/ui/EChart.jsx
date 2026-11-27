import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import { setOpt, updateOpt } from '../views/shared.js';

export function adaptForWidth(option, width) {
  if (!option || width >= 520) return option;
  const next = structuredClone(option);
  const axes = [].concat(next.xAxis || []);
  for (const ax of axes) {
    if (!ax) continue;
    ax.splitNumber = Math.min(ax.splitNumber || 4, 4);
    ax.axisLabel = { ...(ax.axisLabel || {}), hideOverlap: true };
    const labels = ax.data;
    if (Array.isArray(labels) && labels.length > 8) {
      const step = Math.ceil(labels.length / 4);
      const prev = ax.axisLabel.formatter;
      ax.axisLabel.formatter = (v, i) => {
        if (typeof i === 'number' && i % step !== 0) return '';
        return typeof prev === 'function' ? prev(v, i) : v;
      };
    }
  }
  if (Array.isArray(next.xAxis)) next.xAxis = axes;
  else if (next.xAxis) next.xAxis = axes[0];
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
