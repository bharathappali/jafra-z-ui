import { useMemo, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Selector } from '@astryxdesign/core/Selector';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { qs } from '../app/core.js';
import { setChatOpen, useStore } from '../app/store.js';
import { GROUP_ORDER } from '../charts/registry.js';
import { GROUP_LABEL } from '../views/shared.js';
import { Panel } from '../ui/Panel.jsx';
import { EChart } from '../ui/EChart.jsx';
import { ChartTable } from '../ui/ChartTable.jsx';
import { useLiveData } from '../live/useLiveData.js';
import { askKusma } from '../kusma/bus.js';
import { api, jvmRef, chartTheme } from '../app/core.js';
import { buildOption } from '../charts/registry.js';

export function ChartsPage() {
  const s = useStore();
  const charts = s.chartList || [];
  const initial = qs.get('chart') || charts[0]?.id || '';
  const [chartId, setChartId] = useState(initial);
  const [view, setView] = useState('default');
  const [showTable, setShowTable] = useState(false);

  const selected = charts.find((c) => c.id === chartId) || charts[0];
  const selectorOptions = useMemo(() => {
    const by = {};
    for (const c of charts) {
      const g = c.group || 'other';
      (by[g] ||= []).push({ value: c.id, label: c.title || c.id, disabled: c.unavailable });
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

  const views = selected?.views || [];

  return (
    <div className="jz-page jz-charts">
      <header className="jz-page-header">
        <h1 tabIndex={-1}>Charts</h1>
        <p className="jz-muted">{charts.length} views · {new Set(charts.map((c) => c.group)).size} subsystems</p>
      </header>

      {s.loadError ? (
        <Banner status="error" title="Analyzer error">{String(s.loadError.message || s.loadError)}</Banner>
      ) : null}

      <Selector
        label="Chart"
        hasSearch
        options={selectorOptions}
        value={selected?.id}
        onChange={setChartId}
      />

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
          title={selected ? (GROUP_LABEL[selected.group] || selected.title || 'Chart') : 'Chart'}
          titleLevel={2}
          kpi={typeof data?.summary === 'string' ? data.summary : null}
          stale={isStale}
          lastUpdated={lastUpdated}
          staleReason={error?.message}
          actions={(
            <>
              <Button variant="ghost" onClick={() => setShowTable((v) => !v)}>{showTable ? 'Hide data' : 'Show data'}</Button>
              <Button variant="secondary" onClick={() => { askKusma({ card: { type: 'chart', chart: selected?.id }, send: false }); setChatOpen(true); }}>Ask KUSMA</Button>
            </>
          )}
          footer={selected?.jfr_source ? `JFR: ${selected.jfr_source}` : null}
        >
          {error && !data ? (
            <div>
              <p className="jz-muted">Could not load this chart.</p>
              <Button onClick={() => window.location.reload()}>Retry</Button>
            </div>
          ) : null}
          {option ? <EChart option={option} live ariaLabel={selected?.title || 'Chart'} height={Math.min(600, Math.max(340, window.innerHeight * 0.45))} /> : null}
          {showTable ? <ChartTable series={(data?.series || []).map((x) => ({ name: x.name, latest: x.latest, min: x.min, max: x.max, normal: x.normal }))} /> : null}
        </Panel>
      )}
    </div>
  );
}
