import { Tooltip } from '@astryxdesign/core/Tooltip';

function fmtUtc(ts) {
  if (!ts) return null;
  return new Date(ts).toISOString().slice(11, 19);
}

/**
 * Plain-language stale tooltip. Never surfaces mock/server `message` verbatim
 * (e.g. "simulated stale").
 */
export function staleTooltipText(lastUpdated, _reason = '', now = Date.now()) {
  const clock = fmtUtc(lastUpdated);
  if (!clock) {
    return "Analyzer isn't responding. Showing the last good data when available.";
  }
  const ago = Math.max(0, Math.round((now - lastUpdated) / 1000));
  return `Analyzer isn't responding. Showing the last good data from ${clock} UTC (${ago} s ago).`;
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
