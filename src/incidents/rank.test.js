import { describe, expect, it, beforeEach } from 'vitest';
import { rankReset, stickyTop } from './rank.js';

describe('stickyTop', () => {
  beforeEach(() => rankReset());

  it('returns up to four critical/warning groups', () => {
    const groups = [
      { id: 'a', state: 'critical', vs_normal: 3 },
      { id: 'b', state: 'warning', vs_normal: 2 },
      { id: 'c', state: 'warning', vs_normal: 1.5 },
      { id: 'd', state: 'ok' },
      { id: 'e', state: 'critical', vs_normal: 4 },
    ];
    const top = stickyTop(groups);
    expect(top).toHaveLength(4);
    expect(top.map((g) => g.id)).toContain('e');
    expect(top.map((g) => g.id)).not.toContain('d');
  });
});
