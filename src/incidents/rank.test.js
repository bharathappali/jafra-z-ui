import { describe, expect, it, beforeEach } from 'vitest';
import { rankReset, stickyTop } from './rank.js';

describe('stickyTop', () => {
  beforeEach(() => rankReset());

  it('returns up to four critical/warning groups by group key', () => {
    const groups = [
      { group: 'a', state: 'critical', vs_normal: 3, open_incidents: ['1'] },
      { group: 'b', state: 'warning', vs_normal: 2, open_incidents: [] },
      { group: 'c', state: 'warning', vs_normal: 1.5, open_incidents: [] },
      { group: 'd', state: 'ok', open_incidents: [] },
      { group: 'e', state: 'critical', vs_normal: 4, open_incidents: ['2'] },
    ];
    const top = stickyTop(groups);
    expect(top).toHaveLength(4);
    expect(top.map((g) => g.group)).toContain('e');
    expect(top.map((g) => g.group)).not.toContain('d');
  });
});
