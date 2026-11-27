import { useEffect, useMemo, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Badge } from '@astryxdesign/core/Badge';
import { IconButton } from '@astryxdesign/core/IconButton';
import { List, ListItem } from '@astryxdesign/core/List';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Token } from '@astryxdesign/core/Token';
import { setLive, useStore } from '../app/store.js';
import { Panel } from '../ui/Panel.jsx';
import { EChart } from '../ui/EChart.jsx';
import { laneGroups, laneHeight, laneOption } from '../charts/lanes.js';
import { api, chartTheme, jvmRef } from '../app/core.js';
import { clock, fmt, fmtUnit, groupName as groupLabel, isOpen, metricLabel } from '../views/shared.js';
import { typeTitle } from '../incidents/model.js';
import { stickyTop } from '../incidents/rank.js';
import { useLiveData } from '../live/useLiveData.js';
import { IncidentDetail } from './IncidentDetail.jsx';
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

function kpiText(g) {
  if (g.state === 'unavailable') {
    if ((g.flags || []).includes('nmt_off') || /nmt/i.test(g.reason || '')) return 'NMT is off';
    return g.reason || 'Unavailable';
  }
  if (g.value == null) return 'No samples in this window';
  const vs = g.vs_normal != null && Math.abs(g.vs_normal - 1) > 0.05 ? ` (×${fmt(g.vs_normal)})` : '';
  return `${metricLabel(g.metric)} ${g.stat || 'avg'} ${fmtUnit(g.value, g.unit)}${g.normal != null ? ` · normally ${fmtUnit(g.normal, g.unit)}` : ''}${vs}`;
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
    grid: { left: 36, right: 8, top: 8, bottom: 20 },
    xAxis: { type: 'time', axisLabel: { hideOverlap: true } },
    yAxis: { type: 'value', splitNumber: 3 },
    series: [{ type: 'line', data: points, showSymbol: false, areaStyle: { opacity: 0.12 } }],
  } : null;
  const topInc = incidents
    .filter((i) => i.group === g.group)
    .sort((a, b) => (Number(isOpen(b)) - Number(isOpen(a))) || ((SEV[b.level] || 0) - (SEV[a.level] || 0)))[0];
  const showStale = !!(live.error || live.isStale) && live.data;

  return (
    <Panel
      id={`sub-${g.group}`}
      title={`${idx + 1}. ${groupName(g)}`}
      titleLevel={3}
      badge={<Badge variant="neutral" label={g.state} />}
      kpi={kpiText(g)}
      stale={!!showStale}
      lastUpdated={live.lastUpdated}
      staleReason={live.error ? String(live.error.message || live.error) : ''}
    >
      {topInc ? <p className="jz-muted">{topInc.headline || topInc.felt || typeTitle(topInc.type)}</p> : <p className="jz-muted">No incident in this window</p>}
      {option ? (
        <EChart option={option} height={120} ariaLabel={`${groupName(g)} over the window`} />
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
    return laneOption(s.timeline, incidents, lanes, { theme: chartTheme(), selectedId: sel });
  }, [s.timeline, incidents, lanes, s.theme, sel]);

  const winText = windowLabel(s.report?.window || s.timeline?.window);

  return (
    <div className="jz-page jz-incidents" aria-busy={!s.report && !s.loadError}>
      <header className="jz-page-header">
        <h1 tabIndex={-1}>Incident report</h1>
        <p className="jz-muted">{open} open · {incidents.length} total{winText ? ` · ${winText}` : ''}</p>
        <div className="jz-live">
          <StatusDot variant={s.live ? 'success' : 'neutral'} label={s.live ? 'Live' : 'Paused'} />
          <span className={s.live ? 'jz-live-pulse' : ''}>{s.live ? 'Live' : 'Paused'}</span>
          <IconButton
            label={s.live ? 'Pause live updates' : 'Resume live updates'}
            icon={<span aria-hidden="true">{s.live ? '❚❚' : '▶'}</span>}
            onClick={() => setLive(!s.live)}
          />
        </div>
      </header>

      {s.loadError ? (
        <Banner status="error" title="Analyzer error" description={String(s.loadError.message || s.loadError)} />
      ) : null}

      <div className="jz-sev" role="list">
        {(['critical', 'warning', 'ok']).map((k) => (
          <div key={k} className={`jz-sev-box jz-sev-${k}`} role="listitem" aria-label={`${k}: ${bySev[k].length} subsystems`}>
            <h2>{k === 'ok' ? 'OK' : k[0].toUpperCase() + k.slice(1)}</h2>
            <div className="jz-sev-chips">
              {bySev[k].map((g) => (
                <Token
                  key={g.group}
                  label={`${groupName(g)} · ${(g.open_incidents || []).length || incidents.filter((i) => i.group === g.group).length}`}
                  color={k === 'critical' ? 'red' : k === 'warning' ? 'yellow' : 'green'}
                  onClick={() => document.getElementById(`sub-${g.group}`)?.scrollIntoView({ behavior: 'smooth' })}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {laneOpt ? (
        <Panel title="Timeline" titleLevel={2}>
          <EChart
            option={laneOpt}
            ariaLabel={`Timeline with ${lanes.length} lanes and ${incidents.length} incidents`}
            brush
            onEvents={{ click: (p) => { const id = p?.data?.inc || p?.data?.id; if (id) setSel(id); } }}
            height={laneHeight(lanes.length)}
          />
        </Panel>
      ) : null}

      <div className="jz-inc-grid">
        <div className="jz-inc-list">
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
                  <td>{g.state}{g.state === 'unavailable' && g.reason ? ` · ${g.reason}` : ''}</td>
                  {!phone ? <td>{metricLabel(g.metric)}</td> : null}
                  <td className="jz-num">{g.value == null ? '—' : fmtUnit(g.value, g.unit)}</td>
                  {!phone ? <td className="jz-num">{g.normal == null ? '—' : fmtUnit(g.normal, g.unit)}</td> : null}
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
