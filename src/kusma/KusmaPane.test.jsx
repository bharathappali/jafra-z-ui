import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { state } from '../app/core.js';

const runKusma = vi.hoisted(() => vi.fn());

vi.mock('./harness.js', () => ({ runKusma }));

vi.mock('../services/config.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    baseFor: () => 'http://127.0.0.1:8801',
    kusmaBlockers: () => [],
  };
});

vi.mock('../app/store.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    useStore: () => state,
    setChatOpen: vi.fn(),
    setPersona: vi.fn(),
    setSettingsOpen: vi.fn(),
  };
});

describe('KUSMA mid-run copy (F10)', () => {
  it('uses Thinking / Writing status and Ask a follow-up placeholder', async () => {
    const { composerPlaceholder, paneStatus } = await import('./KusmaPane.jsx');
    expect(paneStatus({ running: true, status: 'Thinking…', turns: [] })).toBe('Thinking…');
    expect(paneStatus({
      running: true,
      status: 'Thinking…',
      turns: [{ role: 'assistant', tools: [{ status: 'complete' }], answer: '' }],
    })).toBe('Writing the answer…');
    expect(composerPlaceholder({ running: true, turns: [] })).toBe('Queued when you send…');
    expect(composerPlaceholder({ running: false, turns: [{ id: 1 }] })).toBe('Ask a follow-up…');
    expect(composerPlaceholder({ running: false, turns: [] })).toBe('Ask KUSMA…');
  });

  it('documents opaque ≤1180 sheet (no translucent .92)', async () => {
    const { readFileSync } = await import('node:fs');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../styles/app.css'), 'utf8');
    expect(css).toMatch(/F10 — opaque sheet/);
    expect(css).toMatch(/background: #FBFBFF/);
    expect(css).not.toMatch(/background: rgba\(255,255,255,\.92\)/);
  });
});

describe('KUSMA tool progress', () => {
  beforeEach(() => {
    state.selected = {
      ns: 'fulfillment',
      pod: 'worker-1',
      container: 'app',
      start: '2024-01-01T10:00:00.000Z',
      startMs: Date.parse('2024-01-01T10:00:00.000Z'),
      jdk: '21',
    };
    state.persona = 'developer';
    state.incidents = [];
    state.starters = null;
    runKusma.mockReset();
  });

  afterEach(() => {
    state.selected = null;
  });

  it('shows a running tool before the answer when TOOL_DELAY_MS elapses', async () => {
    const delay = Number(process.env.TOOL_DELAY_MS || 1000);
    runKusma.mockImplementation(async ({ onEvent }) => {
      onEvent('tool_call', { phase: 'start', name: 'get_jvm_info', args: { window: '1h' } });
      await new Promise((r) => setTimeout(r, delay));
      onEvent('tool_call', { phase: 'end', name: 'get_jvm_info', args: { window: '1h' }, result: { ok: true } });
      onEvent('answer_delta', { text: 'Done.' });
    });

    const { useKusma } = await import('./useKusma.js');
    const { result } = renderHook(() => useKusma());

    await act(async () => {
      result.current.send('What is wrong?');
    });

    await waitFor(() => {
      const tools = result.current.turns.at(-1)?.tools || [];
      expect(tools.some((t) => t.name === 'get_jvm_info' && t.status === 'running')).toBe(true);
    }, { timeout: delay + 500 });

    const running = result.current.turns.at(-1);
    expect(running?.answer).toBeFalsy();

    await waitFor(() => {
      expect(result.current.turns.at(-1)?.answer).toBe('Done.');
    }, { timeout: delay + 1500 });

    const done = result.current.turns.at(-1)?.tools?.[0];
    expect(done?.duration).toBeGreaterThan(0);
    expect(done?.status).toBe('complete');
  });
});