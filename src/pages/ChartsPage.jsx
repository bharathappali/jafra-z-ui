import { useMemo, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Selector } from '@astryxdesign/core/Selector';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { qs } from '../app/core.js';
import { setChatOpen, useStore } from '../app/store.js';
import { GROUP_ORDER, GROUP_LABEL, buildOption, fmtUnit } from '../charts/registry.js';
import { Panel } from '../ui/Panel.jsx';
import { EChart } from '../ui/EChart.jsx';
import { ChartTable } from '../ui/ChartTable.jsx';
import { useLiveData } from '../live/useLiveData.js';
import { askKusma } from '../kusma/bus.js';
import { api, jvmRef, chartTheme } from '../app/core.js';

/** Human view titles (v4.3 phrasing). Prefer chart id; fall back by group. */
export const CHART_DISPLAY_TITLE = {
  'cpu-limit': 'CPU used vs the limit',
  cpu_throttle: 'CPU used vs the limit',
  'heap-used': 'Heap used vs committed',
  heap_used: 'Heap used vs committed',
  'gc-pauses': 'GC pauses',
  gc_pause: 'GC pauses',
  metaspace: 'Metaspace and class loading',
  metaspace_used: 'Metaspace and class loading',
  'code-cache': 'Code cache',
  codecache_used: 'Code cache',
  nmt: 'NMT by category',
  'memory-limits': 'Memory vs the pod limit',
  container_memory: 'Memory vs the pod limit',
  threads: 'Threads over time',
  thread_count: 'Threads over time',
  locks: 'Lock contention by monitor class',
  vt_pinned: 'Virtual thread pinning',
  safepoints: 'Safepoints',
  safepoint: 'Safepoints',
  jit: 'JIT compilations and deopts',
  jit_queue: 'JIT compilations and deopts',
  classes: 'Classes loaded',
  classes_loaded: 'Classes loaded',
  socket: 'Socket read latency',
  socket_read: 'Socket read latency',
  'file-io': 'File I/O',
  file_read: 'File I/O',
  exceptions: 'Exceptions by class',
  alloc_rate: 'Allocation rate',
  'alloc-classes': 'Allocation by class',
  endpoint_latency: 'Endpoint latency',
};

const GROUP_FALLBACK_TITLE = {
  cpu: 'CPU used vs the limit',
  heap: 'Heap used vs committed',
  gc: 'GC pauses',
  metaspace: 'Metaspace and class loading',
  codecache: 'Code cache',
  nmt: 'NMT by category',
  container: 'Memory vs the pod limit',
  threads: 'Threads over time',
  locks: 'Lock contention by monitor class',
  vt: 'Virtual thread pinning',
  safepoint: 'Safepoints',
  jit: 'JIT compilations and deopts',
  classes: 'Classes loaded',
  socket: 'Socket read latency',
  file: 'File I/O',
  exceptions: 'Exceptions by class',
  alloc: 'Allocation rate',
  endpoint: 'Endpoint latency',
};

export function chartDisplayTitle(chart) {
  if (!chart) return 'Chart';
  return (
    CHART_DISPLAY_TITLE[chart.id]
    || GROUP_FALLBACK_TITLE[chart.group]
    || (chart.title && chart.title !== chart.group && chart.title !== chart.id ? chart.title : null)
    || GROUP_LABEL[chart.group]
    || chart.id
  );
}

/** Latest-value subtitle from chart payload (summary string or first series tip). */
export function chartLatestSubtitle(data) {
  if (!data) return null;
  if (typeof data.summary === 'string' && data.summary.trim()) return data.summary;
  const s0 = (data.series || [])[0];
  if (!s0) return null;
  const pts = s0.points || [];
  const last = pts.length ? pts[pts.length - 1] : null;
  const v = s0.latest?.value ?? (Array.isArray(last) ? last[1] : null);
  const unit = s0.latest?.unit || s0.unit || data.unit || '';
  if (v == null) return null;
  const name = s0.name || s0.metric || 'Latest';
  return `${name}: ${fmtUnit(v, unit)}`;
}

export function ChartsPage() {
  const s = useStore();
  const charts = s.chartList || [];
  const initial = qs.get('chart') || charts[0]?.id || '';
  const [chartId, setChartId] = useState(initial);
  const [view, setView] = useState('default');
  const [showTable, setShowTable] = useState(false);

  const selected = charts.find((c) => c.id === chartId) || charts[0];
  const displayTitle = chartDisplayTitle(selected);
  const selectorOptions = useMemo(() => {
    const by = {};
    for (const c of charts) {
      const g = c.group || 'other';
      (by[g] ||= []).push({ value: c.id, label: chartDisplayTitle(c), disabled: c.unavailable });
    }
    return GROUP_ORDER.filter((g) => by[g]).map((g) => ({
      type: 'section',
      title: GROUP_LABEL[g] || g,
      options: by[g],
    }));
  }, [charts]);

  const { data, error, isStale, lastUpdated } = useLiveData(async () => {
    if (!s.selected || !selected) return null;
    return api.client.chart(jvmRef(s.selected), selected.id, { view });
  }, { enabled: !!s.selected && !!selected && !selected.unavailable });

  const option = useMemo(() => {
    if (!data || !selected) return null;
    try {
      return buildOption(selected, data, { theme: chartTheme(), page: true });
    } catch {
      return null;
    }
  }, [data, selected, s.theme]);

  const subtitle = chartLatestSubtitle(data);
  const views = selected?.views || [];

  return (
    <div className="jz-page jz-charts">
      <header className="jz-page-header jz-charts-head">
        <div className="jz-charts-head-text">
          <h1 tabIndex={-1}>Charts</h1>
          <p className="jz-muted">{charts.length} views · {new Set(charts.map((c) => c.group)).size} subsystems</p>
        </div>
        <div className="jz-charts-sel">
          <Selector
            label="Chart"
            hasSearch
            options={selectorOptions}
            value={selected?.id}
            onChange={setChartId}
          />
        </div>
      </header>

      {s.loadError ? (
        <Banner status="error" title="Analyzer error">{String(s.loadError.message || s.loadError)}</Banner>
      ) : null}

      {views.length > 1 ? (
        <SegmentedControl value={view} onChange={setView} label="Chart view">
          {views.map((v) => (
            <SegmentedControlItem key={v.id || v} value={v.id || v} label={v.label || v.id || v} />
          ))}
        </SegmentedControl>
      ) : null}

      {selected?.unavailable ? (
        <Banner status="warning" title="Unavailable">
          {selected.reason || selected.placeholder || 'This view is not available on this JVM.'}
        </Banner>
      ) : (
        <Panel
          title={displayTitle}
          titleLevel={2}
          kpi={subtitle}
          stale={!!(error || (isStale && data))}
          lastUpdated={lastUpdated}
          staleReason=""
          className="jz-charts-panel"
          actions={(
            <>
              <Button
                variant="secondary"
                size="sm"
                label={showTable ? 'Hide data' : 'Show data'}
                onClick={() => setShowTable((v) => !v)}
              />
              <Button
                variant="primary"
                size="sm"
                label="Ask KUSMA"
                onClick={() => { askKusma({ card: { type: 'chart', chart: selected?.id }, send: false }); setChatOpen(true); }}
              />
            </>
          )}
          footer={selected?.jfr_source ? `JFR: ${selected.jfr_source}` : null}
        >
          {error && !data ? (
            <div>
              <p className="jz-muted">Could not load this chart.</p>
              <Button label="Retry" onClick={() => window.location.reload()} />
            </div>
          ) : null}
          {option ? (
            <EChart
              option={option}
              live
              ariaLabel={displayTitle}
              height={Math.min(600, Math.max(340, window.innerHeight * 0.45))}
            />
          ) : null}
          {showTable ? (
            <ChartTable
              series={(data?.series || []).map((x) => ({
                name: x.name, latest: x.latest, min: x.min, max: x.max, normal: x.normal,
              }))}
            />
          ) : null}
        </Panel>
      )}
    </div>
  );
}
