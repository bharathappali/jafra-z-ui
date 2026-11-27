import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const EXACT = [
  '@astryxdesign/core',
  '@astryxdesign/theme-neutral',
  '@astryxdesign/cli',
  'react',
  'react-dom',
  '@stylexjs/stylex',
  'echarts',
  'vite',
];

function versionOf(name) {
  return pkg.dependencies?.[name] ?? pkg.devDependencies?.[name];
}

function isExact(version) {
  if (typeof version !== 'string' || !version) return false;
  return !/^[\^~>=<]|^\*|x|latest/i.test(version.trim());
}

describe('version pins', () => {
  for (const name of EXACT) {
    it(`${name} is pinned to an exact version`, () => {
      const v = versionOf(name);
      expect(v, `${name} must be listed in package.json`).toBeTruthy();
      expect(isExact(v), `${name} must be exact, got ${v}`).toBe(true);
    });
  }

  it('every @astryxdesign/* dependency is exact', () => {
    const all = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const [name, v] of Object.entries(all)) {
      if (!name.startsWith('@astryxdesign/')) continue;
      expect(isExact(v), `${name} must be exact, got ${v}`).toBe(true);
    }
  });
});
