import { useCallback, useEffect, useRef, useState } from 'react';
import { onTick } from '../app/store.js';

const DEFAULT_STALE = 12_500;

export function useLiveData(fetcher, {
  intervalMs = null,
  staleAfterMs = DEFAULT_STALE,
  enabled = true,
} = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const busy = useRef(false);
  const dataRef = useRef(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const refresh = useCallback(async () => {
    if (!enabled || busy.current) return;
    busy.current = true;
    try {
      const next = await fetcherRef.current(dataRef.current);
      dataRef.current = next;
      setData(next);
      setError(null);
      setLastUpdated(Date.now());
    } catch (e) {
      setError(e);
    } finally {
      busy.current = false;
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    refresh();
    const off = onTick(() => { refresh(); });
    let intervalId = null;
    if (intervalMs) intervalId = setInterval(refresh, intervalMs);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      off();
      if (intervalId) clearInterval(intervalId);
      clearInterval(clock);
    };
  }, [enabled, intervalMs, refresh]);

  const isStale = lastUpdated != null && (now - lastUpdated) > staleAfterMs;
  return { data, error, lastUpdated, isStale, refresh };
}
