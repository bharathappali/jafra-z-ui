import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const BUNDLE_MARKERS = [
  'com.acme.OrdersService',
  'STALE_AFTER_S',
  'mock analyzer on',
];

const IMPORT_RE = /from\s+['"][^'"]*mocks[/\\]|from\s+['"][^'"]*\/mocks['"]/;

function walk(dir, pred, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, pred, out);
    else if (pred(p)) out.push(p);
  }
  return out;
}

describe('mocks isolation', () => {
  it('non-test src does not import from mocks/', () => {
    const files = walk(join(root, 'src'), (p) => /\.(js|jsx)$/.test(p) && !/\.test\.(js|jsx)$/.test(p));
    const hits = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      if (IMPORT_RE.test(text)) hits.push(relative(root, file));
    }
    expect(hits).toEqual([]);
  });

  it('dist bundle does not contain mock markers', () => {
    const dist = join(root, 'dist');
    if (!existsSync(dist)) {
      const built = spawnSync('npx', ['vite', 'build'], {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, CI: '1' },
      });
      if (built.status !== 0) {
        throw new Error(`vite build failed (dist missing):\n${built.stderr || built.stdout}`);
      }
    }
    expect(existsSync(dist)).toBe(true);
    const files = walk(dist, (p) => /\.(js|css|html|map)$/.test(p));
    const hits = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const marker of BUNDLE_MARKERS) {
        if (text.includes(marker)) hits.push(`${relative(root, file)}:${marker}`);
      }
    }
    expect(hits).toEqual([]);
  }, 120_000);
});
