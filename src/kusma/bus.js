const listeners = new Set();

export function askKusma(payload) {
  listeners.forEach((fn) => {
    try { fn(payload); } catch { /* ignore */ }
  });
}

export function onAskKusma(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
