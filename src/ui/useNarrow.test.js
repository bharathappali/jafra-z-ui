import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useNarrow } from './useNarrow.js';

describe('useNarrow', () => {
  let listeners;
  beforeEach(() => {
    listeners = new Set();
    vi.stubGlobal('matchMedia', (q) => ({
      matches: String(q).includes('700'),
      media: q,
      addEventListener: (_e, fn) => listeners.add(fn),
      removeEventListener: (_e, fn) => listeners.delete(fn),
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('reads matchMedia', () => {
    const { result } = renderHook(() => useNarrow(700));
    expect(result.current).toBe(true);
  });
});
