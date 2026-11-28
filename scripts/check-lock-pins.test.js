import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));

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

function pkgVersion(name) {
  return pkg.dependencies?.[name] ?? pkg.devDependencies?.[name];
}

function lockVersion(name) {
  return lock.packages?.[`node_modules/${name}`]?.version
    ?? lock.dependencies?.[name]?.version;
}

describe('package-lock agrees with package.json pins', () => {
  for (const name of EXACT) {
    it(`${name} lock version matches package.json`, () => {
      const want = pkgVersion(name);
      const got = lockVersion(name);
      expect(want, `${name} in package.json`).toBeTruthy();
      expect(got, `${name} in package-lock`).toBe(want);
    });
  }
});
