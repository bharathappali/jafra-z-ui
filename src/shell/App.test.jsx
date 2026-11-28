import { describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

vi.mock('./WorkloadPicker.jsx', () => ({
  WorkloadPicker: () => null,
}));

vi.mock('../app/store.js', async (orig) => {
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
      starters: null,
    }),
  };
});

describe('App shell', () => {
  it('has the Jafra banner and main, and no side navigation rail', async () => {
    const { App } = await import('./App.jsx');
    const { container } = render(<App />);
    expect(screen.getByRole('banner', { name: 'Jafra' })).toBeTruthy();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(container.querySelector('.jz-sidenav, [data-component="SideNav"]')).toBeNull();
    expect(container.querySelector('.jz-app')).toBeTruthy();
  });

  it('names the Ask KUSMA pill for icon-only layouts', async () => {
    cleanup();
    const { App } = await import('./App.jsx');
    const { container } = render(<App />);
    const pill = container.querySelector('.jz-kusma-pill');
    expect(pill).toBeTruthy();
    expect(pill.getAttribute('aria-label')).toBe('Ask KUSMA');
  });
});
