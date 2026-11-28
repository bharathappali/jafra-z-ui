import { describe, expect, it, beforeEach } from 'vitest';
import { renderFlame, toTree, flTakeaway } from './flame.js';
import { createAnalyzerHandler } from '../../mocks/analyzer.mjs';

beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = function getContext() {
    return {
      setTransform() {},
      clearRect() {},
      beginPath() {},
      fill() {},
      fillText() {},
      measureText: () => ({ width: 10 }),
      roundRect() {},
      rect() {},
      fillStyle: '',
      font: '',
      textBaseline: '',
      globalAlpha: 1,
    };
  };
});

function mockFlameV2() {
  const handler = createAnalyzerHandler({ anchor: 1_700_000_000_000 });
  let body = null;
  handler(
    { method: 'GET', url: '/v2/jvms/ns/pod/c/flame/cpu', on() {} },
    { writeHead() {}, end(s) { body = JSON.parse(s); } },
  );
  return body;
}

describe('toTree + flTakeaway', () => {
  it('converts v2 flame and yields non-zero your-code share', () => {
    const raw = mockFlameV2();
    const fl = toTree(raw);
    expect(fl).toBeTruthy();
    expect(fl.tree[3]).toBe('root');
    expect(fl.total).toBe(raw.root.total);
    const tk = flTakeaway(fl);
    expect(tk.text).toMatch(/Mostly your code \(\d+%\)/);
    expect(tk.pct(tk.cat.app)).toBeGreaterThan(0);
  });
});

describe('renderFlame toolbar', () => {
  it('exposes search, flip, and reset controls with bordered canvas card', () => {
    document.body.innerHTML = '<div id="h"></div>';
    const host = document.getElementById('h');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return 400; } });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return 300; } });
    const fl = toTree(mockFlameV2());
    renderFlame(host, fl, { fill: true });
    expect(host.querySelector('[data-flq]')).toBeTruthy();
    expect(host.querySelector('[data-flflip]')?.textContent).toMatch(/Flame|Icicle/);
    expect(host.querySelector('[data-flreset]')?.textContent).toBe('Reset zoom');
    expect(host.querySelector('.fl-flip .icon')).toBeTruthy();
    expect(host.querySelector('.fl-card .fl-wrap canvas')).toBeTruthy();
    expect(host.querySelector('.fl-crumbs[hidden]')).toBeTruthy();
    expect(host.querySelector('.fl-legend')).toBeTruthy();
    expect(host.querySelector('.fl-take b')).toBeTruthy();
  });
});

describe('renderFlame fill', () => {
  it('with fill uses at least the wrap height', () => {
    document.body.innerHTML = '<div id="h"></div>';
    const host = document.getElementById('h');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return 400; } });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return 300; } });
    const fl = { total: 10, tree: ['all', 10, 0, 'root', 'all'] };
    renderFlame(host, fl, { fill: true, legend: false, take: false });
    const cv = host.querySelector('canvas');
    expect(cv).toBeTruthy();
    expect(parseInt(cv.style.height, 10)).toBeGreaterThanOrEqual(300);
  });

  it('without fill uses row height 20', () => {
    document.body.innerHTML = '<div id="h2"></div>';
    const host = document.getElementById('h2');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return 400; } });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return 0; } });
    const fl = { total: 10, tree: ['all', 10, 0, 'root', 'all'] };
    renderFlame(host, fl, { legend: false, take: false });
    const cv = host.querySelector('canvas');
    expect(parseInt(cv.style.height, 10)).toBe(22);
  });
});