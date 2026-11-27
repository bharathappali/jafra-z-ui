import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Panel } from './Panel.jsx';

describe('Panel', () => {
  it('exposes a named landmark and heading level', () => {
    render(<Panel title="Heap" titleLevel={2}><p>body</p></Panel>);
    expect(screen.getByRole('heading', { level: 2, name: 'Heap' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Heap' })).toBeTruthy();
  });

  it('shows stale badge only when stale', () => {
    const { rerender } = render(<Panel title="A" stale={false} />);
    expect(screen.queryByRole('status')).toBeNull();
    rerender(<Panel title="A" stale lastUpdated={Date.now() - 20000} reason="timeout" />);
    expect(screen.getByRole('status')).toBeTruthy();
  });
});
