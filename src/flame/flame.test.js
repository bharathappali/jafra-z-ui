import { describe, expect, it, beforeEach } from 'vitest';
import { renderFlame } from './flame.js';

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

describe('renderFlame fill', () => {
  it('with fill uses at least the wrap height', () => {
    document.body.innerHTML = '<div id="h"></div>';
    const host = document.getElementById('h');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return 400; } });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return 300; } });
    const fl = { total: 10, tree: ['root', 10, [], '', 'root'] };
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
    const fl = { total: 10, tree: ['root', 10, [], '', 'root'] };
    renderFlame(host, fl, { legend: false, take: false });
    const cv = host.querySelector('canvas');
    expect(parseInt(cv.style.height, 10)).toBe(22);
  });
});
