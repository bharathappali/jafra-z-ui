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
import { chartTheme } from '../app/core.js';
import { stickyTop } from '../incidents/rank.js';
import { IncidentDetail } from './IncidentDetail.jsx';
import { useNarrow } from '../ui/useNarrow.js';

export function IncidentsPage() {
  const s = useStore();
  const phone = useNarrow(640);
  const [sel, setSel] = useState(null);
  const incidents = s.incidents || [];
  const open = incidents.filter((i) => !i.closed).length;

  useEffect(() => {
    if (!incidents.length) { setSel(null); return; }
    if (sel && incidents.some((i) => i.id === sel)) return;
    const worst = [...incidents].sort((a, b) => {
      const ao = a.closed ? 1 : 0; const bo = b.closed ? 1 : 0;
      if (ao !== bo) return ao - bo;
      return (b.level || 0) - (a.level || 0);
    })[0];
    setSel(worst?.id || null);
  }, [incidents, sel]);

  const bySev = useMemo(() => {
    const groups = { critical: [], warning: [], ok: [] };
    for (const g of s.report?.groups || []) {
      const st = g.state || 'ok';
      if (st === 'critical') groups.critical.push(g);
      else if (st === 'warning') groups.warning.push(g);
      else groups.ok.push(g);
    }
    return groups;
  }, [s.report]);

  const top = useMemo(() => stickyTop(s.report?.groups || []), [s.report]);
  const rest = (s.report?.groups || []).filter((g) => !top.some((t) => (t.id || t.group) === (g.id || g.group)));

  const lanes = useMemo(
    () => (s.timeline ? laneGroups(s.timeline, incidents, s.report) : []),
    [s.timeline, incidents, s.report],
  );
  const laneOpt = useMemo(() => {
    if (!s.timeline || !lanes.length) return null;
    return laneOption(s.timeline, incidents, lanes, { theme: chartTheme(), selectedId: sel });
  }, [s.timeline, incidents, lanes, s.theme, sel]);

  return (
    <div className="jz-page jz-incidents" aria-busy={!s.report && !s.loadError}>
      <header className="jz-page-header">
        <h1 tabIndex={-1}>Incident report</h1>
        <p className="jz-muted">{open} open · {incidents.length} total{s.report?.window ? ` · ${s.report.window}` : ''}</p>
        <div className="jz-live">
          <StatusDot status={s.live ? 'success' : 'neutral'} label={s.live ? 'Live' : 'Paused'} />
          <span className={s.live ? 'jz-live-pulse' : ''}>{s.live ? 'Live' : 'Paused'}</span>
          <IconButton
            aria-label={s.live ? 'Pause live updates' : 'Resume live updates'}
            onClick={() => setLive(!s.live)}
          >
            {s.live ? '❚❚' : '▶'}
          </IconButton>
        </div>
      </header>

      {s.loadError ? (
        <Banner status="error" title="Analyzer error">{String(s.loadError.message || s.loadError)}</Banner>
      ) : null}

      <div className="jz-sev" role="list">
        {(['critical', 'warning', 'ok']).map((k) => (
          <div key={k} className={`jz-sev-box jz-sev-${k}`} role="listitem" aria-label={`${k}: ${bySev[k].length} subsystems`}>
            <h2>{k === 'ok' ? 'OK' : k[0].toUpperCase() + k.slice(1)}</h2>
            <div className="jz-sev-chips">
              {bySev[k].map((g) => (
                <Token
                  key={g.id || g.name}
                  onClick={() => document.getElementById(`sub-${g.id || g.name}`)?.scrollIntoView({ behavior: 'smooth' })}
                >
                  {g.name || g.id} · {g.incident_count ?? 0}
                </Token>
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
              const ao = a.closed ? 1 : 0; const bo = b.closed ? 1 : 0;
              if (ao !== bo) return ao - bo;
              if ((b.level || 0) !== (a.level || 0)) return (b.level || 0) - (a.level || 0);
              return Date.parse(b.start || 0) - Date.parse(a.start || 0);
            }).map((i) => (
              <ListItem
                key={i.id}
                selected={i.id === sel}
                onClick={() => setSel(i.id)}
              >
                <StatusDot status={i.closed ? 'neutral' : (i.level >= 2 ? 'error' : 'warning')} label={i.closed ? 'Closed' : 'Open'} />
                <span>{i.title || i.type}</span>
                <span className="jz-muted jz-small">{i.subsystem} · {i.start}</span>
                <Badge status={i.closed ? 'neutral' : 'error'}>{i.closed ? 'Closed' : 'Open'}</Badge>
              </ListItem>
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
          <Panel
            key={g.id || g.name}
            id={`sub-${g.id || g.name}`}
            title={`${idx + 1}. ${g.name || g.id}`}
            titleLevel={3}
            badge={<Badge>{g.state}</Badge>}
            kpi={g.kpi}
            footer={g.jfr_source ? `JFR: ${g.jfr_source}` : null}
          >
            <div id={`sub-${g.id || g.name}`} />
            <p className="jz-muted">{g.top_incident || g.summary || '—'}</p>
          </Panel>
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
                <tr key={g.id || g.group || g.name}>
                  <th scope="row">{g.name || g.group || g.id}</th>
                  <td>{g.state}{g.state === 'unavailable' && g.reason ? ` · ${g.reason}` : ''}</td>
                  {!phone ? <td>{g.metric}</td> : null}
                  <td className="jz-num">{g.value ?? g.now}</td>
                  {!phone ? <td className="jz-num">{g.normal}</td> : null}
                  <td className="jz-num">{g.vs_normal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}
    </div>
  );
}
