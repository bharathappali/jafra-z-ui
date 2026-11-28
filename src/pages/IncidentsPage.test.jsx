import { describe, expect, it, beforeAll, afterAll, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { Theme } from '@astryxdesign/core/theme';
import { jafraTheme } from '../theme/generated/jafra.js';
import { listenAnalyzer } from '../../mocks/analyzer.mjs';

const ANCHOR = 1_700_000_000_000;
let fixture = null;
let report;
let incidents;

vi.mock('../app/store.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    setLive: vi.fn(),
    useStore: () => ({
      page: 'incidents',
      theme: 'light',
      chatOpen: false,
      persona: 'developer',
      selected: {
        ns: 'fulfillment', pod: 'orders-worker-0', container: 'orders-worker',
        workload: 'orders', start: ANCHOR - 3_600_000, jdk: 21, profile: 'prod', st: 'live',
      },
      workloads: [],
      incidents,
      report,
      timeline: report ? { window: report.window, lanes: [], incidents } : null,
      chartList: [],
      settingsOpen: false,
      live: true,
      loadError: null,
      starters: null,
      info: { gc: { old: 'G1Old', young: 'G1Young' }, jdk: 21 },
    }),
  };
});

describe('IncidentsPage with analyzer fixtures', () => {
  const errors = [];

  beforeAll(async () => {
    vi.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args.map(String).join(' '));
    });
    fixture = await listenAnalyzer({
      port: 0,
      anchor: ANCHOR,
      boot: ANCHOR,
      now: () => ANCHOR + 5_000,
    });
    report = await (await fetch(`${fixture.baseUrl}/v2/jvms/ns/pod/c/report`)).json();
    incidents = (await (await fetch(`${fixture.baseUrl}/v2/jvms/ns/pod/c/incidents`)).json()).incidents;
  });

  afterAll(async () => {
    console.error.mockRestore?.();
    await fixture?.close();
  });

  it('renders v43 fields without object Object or undefined', async () => {
    const { IncidentsPage } = await import('./IncidentsPage.jsx');
    const { container } = render(
      <Theme theme={jafraTheme} mode="light">
        <IncidentsPage />
      </Theme>,
    );
    await waitFor(() => {
      expect(container.textContent).toMatch(/Incident report/i);
    });
    const text = container.textContent || '';
    expect(text).toMatch(/CPU|Threads|Allocation|open/i);
    expect(text).not.toMatch(/\[object Object\]/);
    expect(text).not.toMatch(/\bundefined\b/);
    expect(text).not.toMatch(/\-\d{10,}\-/);
    expect(errors.some((e) => /Unknown event handler property/.test(e))).toBe(false);
  });
});
