import { Card } from '@astryxdesign/core/Card';
import { StaleBadge } from '../live/StaleBadge.jsx';
import { ErrorBoundary } from './ErrorBoundary.jsx';

let panelSeq = 0;

export function Panel({
  id: idProp,
  title,
  titleLevel = 2,
  badge,
  kpi,
  actions,
  footer,
  children,
  stale = false,
  lastUpdated,
  staleReason,
  dense = false,
  className = '',
}) {
  const titleId = `jz-panel-${++panelSeq}`;
  const Heading = `h${titleLevel}`;
  return (
    <section id={idProp} className={`jz-panel ${dense ? 'jz-panel--dense' : ''} ${className}`.trim()} aria-labelledby={titleId}>
      <Card padding={dense ? 3 : 4} elevation="low" className="jz-panel-card">
        <header className={`jz-panel-header${stale ? ' jz-panel-header--stale' : ''}`}>
          <Heading id={titleId} className="jz-panel-title" tabIndex={-1}>{title}</Heading>
          {badge}
          {kpi ? <div className="jz-panel-kpi jz-muted">{kpi}</div> : null}
          {actions ? <div className="jz-panel-actions">{actions}</div> : null}
          {stale ? <StaleBadge lastUpdated={lastUpdated} reason={staleReason} /> : null}
        </header>
        <div className="jz-panel-body"><ErrorBoundary>{children}</ErrorBoundary></div>
        {footer ? <footer className="jz-panel-footer">{footer}</footer> : null}
      </Card>
    </section>
  );
}
