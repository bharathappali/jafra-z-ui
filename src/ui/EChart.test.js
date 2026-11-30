import { describe, expect, it } from 'vitest';
import { adaptForWidth } from './EChart.jsx';

describe('adaptForWidth', () => {
  it('leaves wide charts untouched structurally', () => {
    const opt = { xAxis: { type: 'category', data: ['a', 'b', 'c'] } };
    const out = adaptForWidth(opt, 800);
    expect(out.xAxis.data).toEqual(['a', 'b', 'c']);
    expect(out.xAxis.axisLabel.hideOverlap).toBe(true);
    expect(out.xAxis.axisLabel.interval).toBe('auto');
  });

  it('thins labels on narrow charts', () => {
    const data = Array.from({ length: 20 }, (_, i) => `t${i}`);
    const opt = { xAxis: { type: 'category', data } };
    const out = adaptForWidth(opt, 380);
    expect(out.xAxis.axisLabel.hideOverlap).toBe(true);
    expect(out.xAxis.splitNumber).toBe(3);
    expect(out.xAxis.axisLabel.formatter(data[0], 0)).toBe('t0');
    expect(out.xAxis.axisLabel.formatter(data[1], 1)).toBe('');
  });

  it('thins timeline lane y labels at 390', () => {
    const data = ['CPU', 'Heap', 'GC', 'Threads', 'Allocation', 'Locks'];
    const opt = { yAxis: { type: 'category', data, axisLabel: { formatter: (v) => v } } };
    const out = adaptForWidth(opt, 390);
    expect(out.yAxis.axisLabel.hideOverlap).toBe(true);
    const shown = data.map((d, i) => out.yAxis.axisLabel.formatter(d, i)).filter(Boolean);
    expect(shown.length).toBeLessThanOrEqual(4);
    expect(shown.length).toBeGreaterThan(0);
  });

  it('keeps formatter functions without structuredClone', () => {
    const custom = (v) => `•${v}`;
    const opt = { xAxis: { type: 'category', data: ['a', 'b'], axisLabel: { formatter: custom } } };
    const out = adaptForWidth(opt, 400);
    expect(out.xAxis.axisLabel.formatter).toBe(custom);
    expect(out.xAxis.axisLabel.formatter('x')).toBe('•x');
    expect(opt.xAxis.axisLabel.formatter).toBe(custom);
  });
});
