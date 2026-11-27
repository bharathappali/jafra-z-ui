import { describe, expect, it } from 'vitest';
import { adaptForWidth } from './EChart.jsx';

describe('adaptForWidth', () => {
  it('leaves wide charts untouched structurally', () => {
    const opt = { xAxis: { type: 'category', data: ['a', 'b', 'c'] } };
    expect(adaptForWidth(opt, 800).xAxis.data).toEqual(['a', 'b', 'c']);
  });

  it('thins labels on narrow charts', () => {
    const data = Array.from({ length: 20 }, (_, i) => `t${i}`);
    const opt = { xAxis: { type: 'category', data } };
    const out = adaptForWidth(opt, 400);
    expect(out.xAxis.axisLabel.hideOverlap).toBe(true);
    expect(out.xAxis.axisLabel.formatter(data[0], 0)).toBe('t0');
    expect(out.xAxis.axisLabel.formatter(data[1], 1)).toBe('');
  });
});
