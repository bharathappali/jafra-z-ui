import { describe, expect, it, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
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
      // Keep live off so AttentionPanel / onTick do not touch window after teardown.
      live: false,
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

  afterEach(() => {
    cleanup();
  });

  afterAll(async () => {
    cleanup();
    console.error.mockRestore?.();
    await fixture?.close();
  });

  it('documents a single selected-row accent (no double highlight rules)', async () => {
    const { readFileSync } = await import('node:fs');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../styles/app.css'), 'utf8');
    expect(css).toMatch(/F5 — one accent wash/);
    expect(css).toMatch(/background: transparent !important/);
    expect(css).toMatch(/#D0D2F0/);
  });

  it('shows stale on first-fetch failure with no last-good data', async () => {
    const { showAttentionStale } = await import('./IncidentsPage.jsx');
    expect(showAttentionStale(new Error('simulated stale'), false, null)).toBe(true);
    expect(showAttentionStale(null, true, null)).toBe(false);
    expect(showAttentionStale(null, true, { points: [] })).toBe(true);
    expect(showAttentionStale(null, false, { points: [] })).toBe(false);
  });

  it('formats attention mini-chart axes in UTC and units', async () => {
    const { attentionUtcLabel, attentionYLabel } = await import('./IncidentsPage.jsx');
    expect(attentionUtcLabel(Date.parse('2024-01-02T15:04:00.000Z'))).toBe('15:04');
    expect(attentionYLabel(1_800_000_000, 'bytes')).toMatch(/GiB|GB|MiB|MB/);
    expect(attentionYLabel(180_000, 'us')).toMatch(/ms/);
  });

  it('renders v43 fields without object Object or undefined', async () => {
    const { IncidentsPage } = await import('./IncidentsPage.jsx');
    const { container, unmount } = render(
      <Theme theme={jafraTheme} mode="light">
        <IncidentsPage />
      </Theme>,
    );
    try {
      await waitFor(() => {
        expect(container.textContent).toMatch(/Incident report/i);
      });
      const text = container.textContent || '';
      expect(text).toMatch(/CPU|Threads|Allocation|open/i);
      expect(text).not.toMatch(/\[object Object\]/);
      expect(text).not.toMatch(/\bundefined\b/);
      expect(text).not.toMatch(/\-\d{10,}\-/);
      expect(errors.some((e) => /Unknown event handler property/.test(e))).toBe(false);
    } finally {
      unmount();
    }
  });
});
