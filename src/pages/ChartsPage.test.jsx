import { describe, expect, it, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Theme } from '@astryxdesign/core/theme';
import { jafraTheme } from '../theme/generated/jafra.js';
import { listenAnalyzer } from '../../mocks/analyzer.mjs';
import { chartDisplayTitle, chartLatestSubtitle } from './ChartsPage.jsx';

const ANCHOR = 1_700_000_000_000;
let fixture = null;
let chartList = [];

vi.mock('../live/useLiveData.js', () => ({
  useLiveData: () => ({
    data: { summary: 'CPU used vs the limit: 42%', series: [] },
    error: null,
    isStale: false,
    lastUpdated: ANCHOR,
  }),
}));

vi.mock('../ui/EChart.jsx', () => ({
  EChart: () => <div data-testid="echart-stub" />,
}));

vi.mock('../charts/registry.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    buildOption: () => null,
  };
});

vi.mock('../app/store.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    setLive: vi.fn(),
    setChatOpen: vi.fn(),
    useStore: () => ({
      page: 'charts',
      theme: 'light',
      chatOpen: false,
      persona: 'developer',
      selected: {
        ns: 'fulfillment', pod: 'orders-worker-0', container: 'orders-worker',
        workload: 'orders', start: ANCHOR - 3_600_000, jdk: 21, profile: 'prod', st: 'live',
      },
      workloads: [],
      incidents: [],
      report: null,
      timeline: null,
      chartList,
      settingsOpen: false,
      live: false,
      loadError: null,
      starters: null,
      info: { gc: { old: 'G1Old', young: 'G1Young' }, jdk: 21 },
    }),
  };
});

describe('chartDisplayTitle / chartLatestSubtitle', () => {
  it('maps cpu chart ids to v4.3 human title', () => {
    expect(chartDisplayTitle({ id: 'cpu-limit', group: 'cpu', title: 'cpu' })).toBe('CPU used vs the limit');
    expect(chartDisplayTitle({ id: 'cpu_throttle', group: 'cpu', title: 'cpu' })).toBe('CPU used vs the limit');
  });

  it('formats latest subtitle from series tip', () => {
    expect(chartLatestSubtitle({ summary: 'CPU used vs the limit: 42%' })).toBe('CPU used vs the limit: 42%');
    expect(chartLatestSubtitle({
      series: [{ name: 'Throttle', unit: 'pct', points: [[0, 10], [1, 42]] }],
    })).toMatch(/Throttle:/);
  });
});

describe('ChartsPage chrome', () => {
  beforeAll(async () => {
    fixture = await listenAnalyzer({ anchor: ANCHOR, port: 0 });
    const res = await fetch(`${fixture.baseUrl}/v2/jvms/ns/pod/c/charts`);
    const body = await res.json();
    chartList = (body.charts || []).map((c) => ({
      ...c,
      unavailable: c.availability && c.availability !== 'available',
    }));
  });
  afterAll(async () => { await fixture?.close(); fixture = null; });
  afterEach(() => { cleanup(); });

  it('shows human title, Show data, and Ask KUSMA', async () => {
    const { ChartsPage } = await import('./ChartsPage.jsx');
    render(
      <Theme theme={jafraTheme} mode="light">
        <ChartsPage />
      </Theme>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Charts' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'CPU used vs the limit' })).toBeTruthy();
    expect(screen.getByText(/CPU used vs the limit: 42%/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Show data' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ask KUSMA' })).toBeTruthy();
  });
});
