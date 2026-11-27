import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StaleBadge } from './StaleBadge.jsx';

describe('StaleBadge', () => {
  it('is a status region with a focusable pill', () => {
    render(<StaleBadge lastUpdated={Date.now() - 15000} reason="timeout" />);
    expect(screen.getByRole('status')).toBeTruthy();
    const pill = screen.getByText('Stale');
    expect(pill.getAttribute('tabindex')).toBe('0');
  });
});
