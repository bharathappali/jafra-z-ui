import { useEffect, useMemo, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Badge } from '@astryxdesign/core/Badge';
import { IconButton } from '@astryxdesign/core/IconButton';
import { List, ListItem } from '@astryxdesign/core/List';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Card } from '@astryxdesign/core/Card';
import { setLive, useStore } from '../app/store.js';
import { Panel } from '../ui/Panel.jsx';
import { EChart } from '../ui/EChart.jsx';
import { laneGroups, laneHeight, laneOption } from '../charts/lanes.js';
import { api, chartTheme, jvmRef } from '../app/core.js';
import { clock, fmt, fmtUnit, groupName as groupLabel, GROUP_COLOR, isOpen, metricLabel } from '../views/shared.js';
import { typeTitle } from '../incidents/model.js';
import { stickyTop } from '../incidents/rank.js';
import { useLiveData } from '../live/useLiveData.js';
import { IncidentDetail } from './IncidentDetail.jsx';
import { PauseIcon, PlayIcon } from '../ui/icons.jsx';
import { useNarrow } from '../ui/useNarrow.js';

const SEV = { critical: 3, warning: 2, info: 1 };

function groupName(g) {
  const key = typeof g === 'string' ? g : g?.group;
  return groupLabel(key) || '—';
}

function windowLabel(win) {
  if (!win || typeof win !== 'object') return '';
  const a = clock(win.from);
  const b = clock(win.to);
  if (!a || !b) return '';
  return `${a}–${b} UTC · last 15m`;
}

function normUnit(unit) {
  if (unit === 'count_per_s') return 'per_s';
  return unit;
}

function kpiText(g) {
  if (g.state === 'unavailable') {
    if ((g.flags || []).includes('nmt_off') || /nmt/i.test(g.reason || '')) return 'NMT is off';
    return g.reason || 'Unavailable';
  }
  if (g.value == null) return 'No samples in this window';
  const unit = normUnit(g.unit);
  const vs = g.vs_normal != null && Math.abs(g.vs_normal - 1) > 0.05 ? ` (×${fmt(g.vs_normal)})` : '';
  return `${metricLabel(g.metric)} ${g.stat || 'avg'} ${fmtUnit(g.value, unit)}${g.normal != null ? ` · normally ${fmtUnit(g.normal, unit)}` : ''}${vs}`;
}

function stateVariant(state) {
  if (state === 'critical') return 'error';
  if (state === 'warning') return 'warning';
  if (state === 'ok') return 'success';
  return 'neutral';
}

function incidentCount(g, incidents) {
  return (g.open_incidents || []).length || incidents.filter((i) => i.group === g.group).length;
}

/** Stale pill when fetch failed or last-good data aged out (including first-fetch 503). */
export function showAttentionStale(error, isStale, data) {
  return !!(error || (isStale && data));
}

/** Mini-chart x labels in UTC (HH:MM), matching the rest of the page. */
export function attentionUtcLabel(value) {
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toISOString().slice(11, 16);
}

/** Mini-chart y labels using the subsystem unit (MiB/s, ms, …). */
export function attentionYLabel(value, unit) {
  return fmtUnit(value, normUnit(unit));
}

function AttentionPanel({ g, idx, incidents }) {
  const s = useStore();
  const ref = s.selected ? jvmRef(s.selected) : null;
  const live = useLiveData(async () => {
    if (!ref || !g.metric) return null;
    const q = await api.client.query(ref, { metric: g.metric, stat: g.stat || 'avg', step: '30s', group: g.group });
    return q;
  }, { enabled: !!ref && !!g.metric, staleAfterMs: 12_500 });

  const points = (live.data?.points || []).map((p) => (Array.isArray(p) ? p : [p.t, p.v]));
  const option = points.length ? {
    grid: { left: 8, right: 14, top: 8, bottom: 28, containLabel: true },
    xAxis: {
      type: 'time',
      axisLabel: {
        hideOverlap: true,
        fontSize: 9,
        formatter: (v) => attentionUtcLabel(v),
      },
    },
    yAxis: {
      type: 'value',
      splitNumber: 3,
      axisLabel: {
        hideOverlap: true,
        fontSize: 9,
        formatter: (v) => attentionYLabel(v, g.unit),
      },
    },
    series: [{ type: 'line', data: points, showSymbol: false, areaStyle: { opacity: 0.12 } }],
  } : null;
  const topInc = incidents
    .filter((i) => i.group === g.group)
    .sort((a, b) => (Number(isOpen(b)) - Number(isOpen(a))) || ((SEV[b.level] || 0) - (SEV[a.level] || 0)))[0];
  const showStale = showAttentionStale(live.error, live.isStale, live.data);

  return (
    <Panel
      id={`sub-${g.group}`}
      title={`${idx + 1}. ${groupName(g)}`}
      titleLevel={3}
      badge={<Badge variant="neutral" label={g.state} />}
      kpi={kpiText(g)}
      stale={!!showStale}
      lastUpdated={live.lastUpdated}
      staleReason=""
    >
      {topInc ? <p className="jz-muted">{topInc.headline || topInc.felt || typeTitle(topInc.type)}</p> : <p className="jz-muted">No incident in this window</p>}
      {option ? (
        <EChart option={option} height={120} ariaLabel={`${groupName(g)} over the window`} />
      ) : live.error ? (
        <p className="jz-muted jz-small">Analyzer isn't responding. Retrying…</p>
      ) : (
        <p className="jz-muted jz-small">Waiting for samples…</p>
      )}
    </Panel>
  );
}

export function IncidentsPage() {
  const s = useStore();
  const phone = useNarrow(640);
  const [sel, setSel] = useState(null);
  const incidents = s.incidents || [];
  const open = incidents.filter(isOpen).length;

  useEffect(() => {
    if (!incidents.length) { setSel(null); return; }
    if (sel && incidents.some((i) => i.id === sel)) return;
    const worst = [...incidents].sort((a, b) => {
      const ao = isOpen(a) ? 0 : 1; const bo = isOpen(b) ? 0 : 1;
      if (ao !== bo) return ao - bo;
      return (SEV[b.level] || 0) - (SEV[a.level] || 0);
    })[0];
    setSel(worst?.id || null);
  }, [incidents, sel]);

  const bySev = useMemo(() => {
    const groups = { critical: [], warning: [], ok: [] };
    for (const g of s.report?.groups || []) {
      if (g.state === 'unavailable') continue;
      const st = g.state || 'ok';
      if (st === 'critical') groups.critical.push(g);
      else if (st === 'warning') groups.warning.push(g);
      else groups.ok.push(g);
    }
    return groups;
  }, [s.report]);

  const top = useMemo(() => stickyTop(s.report?.groups || []), [s.report]);
  const rest = (s.report?.groups || []).filter((g) => !top.some((t) => t.group === g.group));

  const lanes = useMemo(
    () => (s.timeline ? laneGroups(s.timeline, incidents, s.report) : []),
    [s.timeline, incidents, s.report],
  );
  const laneOpt = useMemo(() => {
    if (!s.timeline || !lanes.length) return null;
    const base = laneOption(s.timeline, incidents, lanes, { theme: chartTheme(), selectedId: sel });
    const yAxis = base.yAxis;
    const mergeAxis = (ax) => (ax ? {
      ...ax,
      axisLabel: { ...(ax.axisLabel || {}), hideOverlap: true, interval: 'auto' },
    } : ax);
    if (Array.isArray(yAxis)) {
      return { ...base, yAxis: yAxis.map(mergeAxis) };
    }
    return { ...base, yAxis: mergeAxis(yAxis) };
  }, [s.timeline, incidents, lanes, s.theme, sel]);

  const winText = windowLabel(s.report?.window || s.timeline?.window);
  const winTo = s.report?.window?.to || s.timeline?.window?.to;
  const winToZ = winTo ? `${clock(winTo)}Z` : '—';

  return (
    <div className="jz-page jz-incidents" aria-busy={!s.report && !s.loadError}>
      <header className="jz-page-header">
        <h1 tabIndex={-1}>Incident report</h1>
        <p className="jz-muted">{open} open · {incidents.length} total{winText ? ` · ${winText}` : ''}</p>
      </header>

      {s.loadError ? (
        <Banner status="error" title="Analyzer error" description={String(s.loadError.message || s.loadError)} />
      ) : null}

      <div className="jz-sev" role="list">
        {(['critical', 'warning', 'ok']).map((k) => (
          <div key={k} className={`jz-sev-box jz-sev-${k}`} role="listitem" aria-label={`${k}: ${bySev[k].length} subsystems`}>
            <div className="jz-sev-head">
              <h2>{k === 'ok' ? 'OK' : k.toUpperCase()}</h2>
              <span className="jz-sev-total" aria-hidden="true">{bySev[k].length}</span>
            </div>
            <div className="jz-sev-chips">
              {bySev[k].map((g) => {
                const n = incidentCount(g, incidents);
                return (
                  <button
                    key={g.group}
                    type="button"
                    className="jz-sev-chip"
                    onClick={() => document.getElementById(`sub-${g.group}`)?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    <span className="jz-sev-dot" style={{ background: GROUP_COLOR[g.group] || '#9FA1FF' }} aria-hidden="true" />
                    <span className="jz-sev-chip-name">{groupName(g)}</span>
                    <span className="jz-sev-chip-count jz-num">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {laneOpt ? (
        <section className="jz-timeline-panel jz-panel">
          <Card padding={4} elevation="low" className="jz-panel-card">
            <header className="jz-timeline-header">
              <div className="jz-timeline-heading">
                <h2 className="jz-panel-title" tabIndex={-1}>Timeline</h2>
                <p className="jz-muted jz-timeline-sub">
                  One lane per subsystem that left normal. Drag on a chart to pick a time range.
                </p>
              </div>
              <div className="jz-live jz-timeline-live">
                <StatusDot variant={s.live ? 'success' : 'neutral'} label={s.live ? 'Live' : 'Paused'} />
                <span className={s.live ? 'jz-live-pulse' : ''}>{s.live ? 'Live' : 'Paused'}</span>
                <span className="jz-muted jz-small">window to {winToZ} · every 5 s</span>
                <IconButton
                  label={s.live ? 'Pause live updates' : 'Resume live updates'}
                  icon={s.live ? <PauseIcon /> : <PlayIcon />}
                  onClick={() => setLive(!s.live)}
                />
              </div>
            </header>
            <EChart
              option={laneOpt}
              ariaLabel={`Timeline with ${lanes.length} lanes and ${incidents.length} incidents`}
              brush
              onEvents={{ click: (p) => { const id = p?.data?.inc || p?.data?.id; if (id) setSel(id); } }}
              height={laneHeight(lanes.length)}
            />
          </Card>
        </section>
      ) : null}

      <div className="jz-inc-grid">
        <div className="jz-inc-list jz-inc-list-card jz-panel-card">
          <h2 className="jz-inc-list-title" tabIndex={-1}>
            Incidents · {open} open · {incidents.length} total
          </h2>
          <List aria-label="Incidents">
            {[...incidents].sort((a, b) => {
              const ao = isOpen(a) ? 0 : 1; const bo = isOpen(b) ? 0 : 1;
              if (ao !== bo) return ao - bo;
              if ((SEV[b.level] || 0) !== (SEV[a.level] || 0)) return (SEV[b.level] || 0) - (SEV[a.level] || 0);
              return Date.parse(b.t0 || 0) - Date.parse(a.t0 || 0);
            }).map((i) => (
              <ListItem
                key={i.id}
                isSelected={i.id === sel}
                onClick={() => setSel(i.id)}
                label={typeTitle(i.type) || i.headline || i.type}
                description={`${groupName(i.group)} · ${clock(i.t0)}`}
                startContent={(
                  <StatusDot
                    variant={!isOpen(i) ? 'neutral' : (i.level === 'critical' ? 'error' : 'warning')}
                    label={isOpen(i) ? 'Open' : 'Closed'}
                  />
                )}
                endContent={(
                  <Badge
                    variant={isOpen(i) ? 'error' : 'neutral'}
                    label={isOpen(i) ? 'Open' : 'Closed'}
                  />
                )}
              />
            ))}
          </List>
        </div>
        <div className="jz-inc-detail">
          {sel ? <IncidentDetail id={sel} onSelect={setSel} /> : <p className="jz-muted">Select an incident</p>}
        </div>
      </div>

      <h2>Needs attention</h2>
      <div className="jz-attention">
        {top.map((g, idx) => (
          <AttentionPanel key={g.group} g={g} idx={idx} incidents={incidents} />
        ))}
      </div>

      {rest.length ? (
        <Panel title="Other subsystems" titleLevel={2}>
          <table className="jz-dense-table">
            <thead>
              <tr>
                <th scope="col">Subsystem</th>
                <th scope="col">State</th>
                {!phone ? <th scope="col">Metric</th> : null}
                <th scope="col">Now</th>
                {!phone ? <th scope="col">Normal</th> : null}
                <th scope="col">× vs normal</th>
              </tr>
            </thead>
            <tbody>
              {rest.map((g) => (
                <tr key={g.group}>
                  <th scope="row">{groupName(g)}</th>
                  <td>
                    <span className="jz-other-state">
                      <StatusDot variant={stateVariant(g.state)} label={g.state || 'unknown'} />
                      <Badge variant="neutral" label={g.state === 'unavailable' && g.reason ? `${g.state} · ${g.reason}` : (g.state || '—')} />
                    </span>
                  </td>
                  {!phone ? <td>{metricLabel(g.metric)}</td> : null}
                  <td className="jz-num">{g.value == null ? '—' : fmtUnit(g.value, normUnit(g.unit))}</td>
                  {!phone ? <td className="jz-num">{g.normal == null ? '—' : fmtUnit(g.normal, normUnit(g.unit))}</td> : null}
                  <td className="jz-num">{g.vs_normal == null ? '—' : `×${fmt(g.vs_normal)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}
    </div>
  );
}