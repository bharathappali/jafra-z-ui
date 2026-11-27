import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';

afterEach(() => cleanup());
import { ErrorBoundary } from './ErrorBoundary.jsx';

function Boom() {
  throw new Error('boom');
}

describe('ErrorBoundary', () => {
  it('shows fallback when a child throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const view = render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(view.getByRole('alert')).toBeTruthy();
    expect(view.getByText('This panel failed to render')).toBeTruthy();
    console.error.mockRestore();
  });

  it('retries after Retry is pressed', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let fail = true;
    function MaybeBoom() {
      if (fail) throw new Error('boom');
      return <p>Recovered</p>;
    }
    const view = render(
      <ErrorBoundary>
        <MaybeBoom />
      </ErrorBoundary>,
    );
    expect(view.getByText('This panel failed to render')).toBeTruthy();
    fail = false;
    fireEvent.click(view.getByRole('button', { name: 'Retry' }));
    expect(view.getByText('Recovered')).toBeTruthy();
    console.error.mockRestore();
  });
});