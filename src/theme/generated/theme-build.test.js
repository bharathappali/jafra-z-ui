import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));

describe('generated jafra theme', () => {
  it('committed artifacts exist', () => {
    for (const f of ['jafra.css', 'jafra.js', 'jafra.d.ts', 'jafra.variants.d.ts']) {
      expect(existsSync(join(dir, f)), f).toBe(true);
    }
  });

  it('css is scoped to the jafra theme', () => {
    const css = readFileSync(join(dir, 'jafra.css'), 'utf8');
    expect(css).toMatch(/data-astryx-theme=["']?jafra["']?/);
  });
});
