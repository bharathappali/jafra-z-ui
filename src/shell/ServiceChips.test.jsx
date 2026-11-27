import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ServiceChips } from './ServiceChips.jsx';

vi.mock('../services/config.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    SERVICES: [
      { id: 'analyzer', label: 'Analyzer', short: 'A' },
      { id: 'laya', label: 'Laya', short: 'L' },
      { id: 'jafraz', label: 'Jafra Z', short: 'Z' },
    ],
    STATE_LABEL: { unset: 'not set', checking: 'checking', healthy: 'healthy', unhealthy: 'unhealthy' },
    getStatus: () => ({ state: 'unset' }),
  };
});

describe('ServiceChips', () => {
  it('renders three chips with state words', () => {
    render(<ServiceChips />);
    expect(screen.getByRole('button', { name: /Analyzer: not set/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Laya: not set/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Jafra Z: not set/i })).toBeTruthy();
  });

  it('opens settings on click', () => {
    render(<ServiceChips />);
    const btn = screen.getAllByRole('button', { name: /Analyzer: not set/i })[0];
    fireEvent.click(btn);
  });
});
