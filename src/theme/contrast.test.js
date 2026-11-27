import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast.js';

describe('theme contrast pairs', () => {
  it('accent fill #5A5CD6 on white meets AA for text', () => {
    expect(contrastRatio('#5A5CD6', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('white on accent fill meets AA', () => {
    expect(contrastRatio('#FFFFFF', '#5A5CD6')).toBeGreaterThanOrEqual(4.5);
  });

  it('ink on body wash meets AA', () => {
    expect(contrastRatio('#24255A', '#F3F3FB')).toBeGreaterThanOrEqual(4.5);
  });

  it('secondary text on body wash meets AA', () => {
    expect(contrastRatio('#5C5E8F', '#F3F3FB')).toBeGreaterThanOrEqual(4.5);
  });

  it('success fill with white text meets AA', () => {
    expect(contrastRatio('#FFFFFF', '#23874A')).toBeGreaterThanOrEqual(4.5);
  });

  it('error fill with white text meets AA', () => {
    expect(contrastRatio('#FFFFFF', '#C9353B')).toBeGreaterThanOrEqual(4.5);
  });

  it('rejects brand accent #6E70E8 as text on white', () => {
    expect(contrastRatio('#6E70E8', '#FFFFFF')).toBeLessThan(4.5);
  });
});
