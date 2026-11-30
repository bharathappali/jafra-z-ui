import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { Theme } from '@astryxdesign/core/theme';
import { jafraTheme } from '../theme/generated/jafra.js';

const FIXTURE_INCIDENTS = [
  {
    id: 'cpu_throttling-1700000000000-0',
    type: 'cpu_throttling',
    group: 'cpu',
    level: 'critical',
    status: 'open',
    t0: '2023-11-14T22:13:30.000Z',
    t1: null,
    headline: 'CPU throttled',
    felt: 'Stalls',
    together: { related: ['pool_saturation-1700000000000-1'] },
    where: [{ frame: 'com.example.Hot', share_pct: 40 }],
    todo: ['Raise the CPU limit', 'Check the hot frame'],
    confidence: 'medium',
    questions: ['Why is CPU throttling open?', 'Which threads burn the quota?'],
    how_bad: {
      evidence: {
        worst: { value: 55, unit: 'pct', at: '2023-11-14T22:14:00.000Z' },
        latest: { value: 42, unit: 'pct' },
      },
    },
    who: { name: 'worker-1', share_pct: 61 },
  },
  {
    id: 'pool_saturation-1700000000000-1',
    type: 'pool_saturation',
    group: 'threads',
    level: 'critical',
    status: 'open',
    t0: '2023-11-14T22:13:45.000Z',
    t1: null,
    headline: 'Pool full',
  },
];

vi.mock('../app/core.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    api: {
      ...mod.api,
      client: {
        ...mod.api.client,
        incident: vi.fn(async (_r, id) => FIXTURE_INCIDENTS.find((i) => i.id === id) || null),
      },
    },
  };
});

vi.mock('../app/store.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    useStore: () => ({
      selected: { ns: 'fulfillment', pod: 'p', container: 'c', start: 1 },
      incidents: FIXTURE_INCIDENTS,
    }),
  };
});

vi.mock('../kusma/bus.js', () => ({ askKusma: vi.fn() }));

describe('IncidentDetail', () => {
  afterEach(() => cleanup());

  it('renders mapped together rows without raw incident ids', async () => {
    const { IncidentDetail } = await import('./IncidentDetail.jsx');
    const { container } = render(
      <Theme theme={jafraTheme} mode="light">
        <IncidentDetail id="cpu_throttling-1700000000000-0" onSelect={vi.fn()} />
      </Theme>,
    );
    await waitFor(() => {
      expect(container.textContent).toMatch(/Pool saturation/i);
    });
    const text = container.textContent || '';
    expect(text).not.toMatch(/\-\d{10,}\-/);
    expect(text).toMatch(/Open since/i);
    expect(text).toMatch(/Where in code/i);
    expect(text).toMatch(/Stack frames and flame graph/i);
    expect(text).toMatch(/What to do/i);
    expect(text).toMatch(/Raise the CPU limit/i);
    expect(text).toMatch(/Confidence medium/i);
    expect(text).toMatch(/Starter questions/i);
    expect(text).toMatch(/throttl/i);
  });
});