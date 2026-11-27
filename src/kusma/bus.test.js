import { describe, expect, it, vi } from 'vitest';
import { askKusma, onAskKusma } from './bus.js';

describe('kusma bus', () => {
  it('delivers ask events', () => {
    const fn = vi.fn();
    const off = onAskKusma(fn);
    askKusma({ text: 'hi' });
    expect(fn).toHaveBeenCalledWith({ text: 'hi' });
    off();
    askKusma({ text: 'no' });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
