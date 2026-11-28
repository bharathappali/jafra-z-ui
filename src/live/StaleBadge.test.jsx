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

  it('puts reason on its own line in the tooltip text', () => {
    const ts = Date.UTC(2024, 0, 1, 12, 0, 0);
    const tip = staleTooltipText(ts, 'simulated stale');
    expect(tip).toMatch(/Showing the last good data\./);
    expect(tip).toMatch(/\nsimulated stale$/);
  });
});