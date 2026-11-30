/** Fail tests on console.error and Astryx dialogLabel warnings (FIX-PLAN-2 R2). */
const _error = console.error.bind(console);
const _warn = console.warn.bind(console);
function asMsg(args) {
  return args.map((a) => {
    if (typeof a === 'string') return a;
    if (a instanceof Error) return a.message;
    try { return JSON.stringify(a); } catch { return String(a); }
  }).join(' ');
}
console.error = (...args) => {
  const msg = asMsg(args);
  // Allow ECharts zero-size noise in jsdom
  if (!/Can't get DOM width or height|Not implemented: HTMLFormElement\.prototype\.requestSubmit/.test(msg)) {
    _error(...args);
    throw new Error(`console.error: ${msg}`);
  }
  _error(...args);
};
console.warn = (...args) => {
  const msg = asMsg(args);
  if (/usePopover:.*dialogLabel|unnamed dialog|dialogLabel|open dialog has no accessible name/.test(msg)) {
    _warn(...args);
    throw new Error(`Forbidden console warn: ${msg}`);
  }
  _warn(...args);
};

/** jsdom does not always expose localStorage under vitest; polyfill for core.js. */
if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage) {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(String(k), String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
    key: (i) => [...map.keys()][i] ?? null,
    get length() { return map.size; },
  };
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

if (typeof globalThis.CSS === 'undefined') globalThis.CSS = {};
if (typeof globalThis.CSS.escape !== 'function') {
  globalThis.CSS.escape = (value) => String(value).replace(/[^a-zA-Z0-9_\u00A0-\uFFFF-]/g, (ch) => `\\${ch}`);
}
if (typeof window !== 'undefined') {
  window.CSS = globalThis.CSS;
}
