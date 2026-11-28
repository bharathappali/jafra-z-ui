import { Tooltip } from '@astryxdesign/core/Tooltip';

function fmt(ts) {
  if (!ts) return '—';
  return `${new Date(ts).toISOString().slice(11, 19)} UTC`;
}

export function staleTooltipText(lastUpdated, reason = '', now = Date.now()) {
  const ago = lastUpdated ? Math.max(0, Math.round((now - lastUpdated) / 1000)) : null;
  const head = `Last updated ${fmt(lastUpdated)}${ago != null ? ` (${ago} s ago)` : ''}. Showing the last good data.`;
  return reason ? `${head}\n${reason}` : head;
}

export function StaleBadge({ lastUpdated, reason = '' }) {
  const tip = staleTooltipText(lastUpdated, reason);
  return (
    <span className="jz-stale" role="status">
      <Tooltip content={tip} focusTrigger="always">
        <span className="jz-stale-pill" tabIndex={0}>Stale</span>
      </Tooltip>
    </span>
  );
}
