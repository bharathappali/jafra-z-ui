import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StaleBadge, staleTooltipText } from './StaleBadge.jsx';

describe('StaleBadge', () => {
  it('is a status region with a focusable pill', () => {
    render(<StaleBadge lastUpdated={Date.now() - 15000} reason="timeout" />);
    expect(screen.getByRole('status')).toBeTruthy();
    const pill = screen.getByText('Stale');
    expect(pill.getAttribute('tabindex')).toBe('0');
  });

  it('uses plain-language copy and never surfaces simulated stale', () => {
    const ts = Date.UTC(2024, 0, 1, 12, 0, 0);
    const tip = staleTooltipText(ts, 'simulated stale', ts + 15_000);
    expect(tip).toBe(
      "Analyzer isn't responding. Showing the last good data from 12:00:00 UTC (15 s ago).",
    );
    expect(tip).not.toMatch(/simulated stale/i);
  });
});
