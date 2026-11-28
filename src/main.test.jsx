import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('./shell/WorkloadPicker.jsx', () => ({
  WorkloadPicker: () => null,
}));

vi.mock('./app/store.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    boot: vi.fn(async () => {}),
    useStore: () => ({
      page: 'incidents',
      theme: 'light',
      chatOpen: false,
      persona: 'developer',
      selected: null,
      workloads: [],
      incidents: [],
      report: null,
      timeline: null,
      chartList: [],
      settingsOpen: false,
      live: true,
      loadError: null,
    }),
  };
});

describe('main entry pieces', () => {
  it('App renders without throwing', async () => {
    const { App } = await import('./shell/App.jsx');
    const { container } = render(<App />);
    expect(container.querySelector('.jz-app')).toBeTruthy();
  });
});
