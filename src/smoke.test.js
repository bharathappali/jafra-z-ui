import { describe, expect, it } from 'vitest';

describe('smoke', () => {
  it('runs under vitest + jsdom', () => {
    expect(typeof document).toBe('object');
    expect(document.createElement('div')).toBeTruthy();
  });
});
