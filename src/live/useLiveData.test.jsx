import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLiveData } from './useLiveData.js';

describe('useLiveData', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('fetches once with prev=null', async () => {
    const fetcher = vi.fn(async () => ({ n: 1 }));
    const { result } = renderHook(() => useLiveData(fetcher, { staleAfterMs: 12_500 }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledWith(null);
    expect(result.current.data).toEqual({ n: 1 });
  });

  it('keeps last good data on failure', async () => {
    let fail = false;
    const fetcher = vi.fn(async () => {
      if (fail) throw new Error('boom');
      return { n: 1 };
    });
    const { result } = renderHook(() => useLiveData(fetcher));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(result.current.data).toEqual({ n: 1 });
    fail = true;
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.data).toEqual({ n: 1 });
    expect(result.current.error).toBeTruthy();
  });

  it('marks stale after threshold', async () => {
    const fetcher = vi.fn(async () => ({ n: 1 }));
    const { result } = renderHook(() => useLiveData(fetcher, { staleAfterMs: 2000 }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(result.current.lastUpdated).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(3500);
    });
    expect(result.current.isStale).toBe(true);
  });
});
