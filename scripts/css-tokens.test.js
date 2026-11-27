import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'src/styles/app.css'), 'utf8');

const LEGACY = [
  '--ink', '--ink-2', '--ink-3', '--hairline', '--glass-soft', '--glass-strong',
  '--font-head', '--font-mono', '--fs-sm', '--periwinkle', '--periwinkle-strong',
  '--hl-grad', '--r-sm', '--idle',
];

describe('app.css tokens', () => {
  it('defines the base .icon stroke rule', () => {
    expect(css).toMatch(/\.icon\s*\{[^}]*fill:\s*none/s);
    expect(css).toMatch(/\.icon\s*\{[^}]*stroke:\s*currentColor/s);
  });

  it('does not reference undefined legacy mockup variables', () => {
    for (const v of LEGACY) {
      const re = new RegExp(`var\\(${v.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}(?![\\w-])`);
      expect(css).not.toMatch(re);
    }
  });
});
