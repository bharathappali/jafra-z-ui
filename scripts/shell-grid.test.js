import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/styles/app.css'), 'utf8');

describe('shell grid CSS contract', () => {
  it('does not force relative z-index on all app children', () => {
    expect(css).not.toMatch(/\.jz-app\s*>\s*\*:not\(\.jz-backdrop\)\s*\{[^}]*z-index:\s*1/);
  });

  it('uses fixed skip link and 100dvh app height', () => {
    expect(css).toMatch(/\.jz-skip\s*\{[^}]*position:\s*fixed/);
    expect(css).toMatch(/\.jz-app\s*\{[^}]*height:\s*100dvh/s);
    expect(css).toMatch(/grid-template-rows:\s*60px\s+minmax\(0,\s*1fr\)/);
  });

  it('places topbar main and kusma on correct grid rows', () => {
    expect(css).toMatch(/\.jz-topbar\s*\{[^}]*grid-row:\s*1/s);
    expect(css).toMatch(/\.jz-main\s*\{[^}]*grid-row:\s*2/s);
    expect(css).toMatch(/\.jz-kusma\s*\{[^}]*grid-row:\s*2/s);
  });

  it('makes chat a fixed sheet at 1180 and full width at 760', () => {
    expect(css).toMatch(/@media \(max-width:\s*1180px\)[\s\S]*?\.jz-kusma\s*\{[^}]*position:\s*fixed/);
    expect(css).toMatch(/@media \(max-width:\s*760px\)[\s\S]*?\.jz-kusma\s*\{[^}]*width:\s*100vw/);
  });
});
