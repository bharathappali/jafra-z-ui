#!/usr/bin/env node
/**
 * Playwright smoke: mocks + Vite on free ports.
 * Checks light/dark at 1440, 1100, 390.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function freePort() {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });
}

async function waitHttp(url, ms = 60_000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`timeout waiting for ${url}`);
}

async function main() {
  const analyzerPort = await freePort();
  const layaPort = await freePort();
  const jafrazPort = await freePort();
  const vitePort = await freePort();
  const env = {
    ...process.env,
    PORT: String(analyzerPort),
    LAYA_PORT: String(layaPort),
    JAFRAZ_PORT: String(jafrazPort),
    STALE_AFTER_S: '2',
    STALE_GROUP: 'thread',
    TOOL_DELAY_MS: '50',
    VITE_ANALYZER_URL: `http://127.0.0.1:${analyzerPort}`,
    VITE_LAYA_URL: `http://127.0.0.1:${layaPort}`,
    VITE_JAFRAZ_URL: `http://127.0.0.1:${jafrazPort}`,
  };
  const kids = [
    spawn(process.execPath, [join(root, 'mocks/analyzer.mjs')], { env, stdio: 'pipe' }),
    spawn(process.execPath, [join(root, 'mocks/llm.mjs')], { env, stdio: 'pipe' }),
    spawn(join(root, 'node_modules/.bin/vite'), ['--port', String(vitePort), '--strictPort', '--host', '127.0.0.1'], {
      env, cwd: root, stdio: 'pipe',
    }),
  ];
  const stop = () => kids.forEach((k) => { try { k.kill('SIGTERM'); } catch { /* */ } });
  process.on('exit', stop);

  const base = `http://127.0.0.1:${vitePort}`;
  await waitHttp(`http://127.0.0.1:${analyzerPort}/v2/workloads`);
  await waitHttp(base);

  const browser = await chromium.launch({ headless: true });
  const errors = [];
  try {
    for (const theme of ['light', 'dark']) {
      for (const [w, h] of [[1440, 900], [1100, 800], [390, 844]]) {
        const page = await browser.newPage({ viewport: { width: w, height: h } });
        page.on('pageerror', (e) => errors.push(`${theme}@${w}: ${e.message}`));
        await page.goto(`${base}/?theme=${theme}&chat=1`, { waitUntil: 'networkidle' });
        const top = await page.locator('.jz-topbar').boundingBox();
        if (!top || Math.abs(top.y - 10) > 4) errors.push(`topbar y=${top?.y} at ${w} ${theme}`);
        await page.goto(`${base}/?theme=${theme}&page=charts`);
        await page.waitForTimeout(500);
        await page.goto(`${base}/?theme=${theme}&settings=1`);
        await page.waitForTimeout(400);
        const settingsOpen = await page.locator('.jz-settings-body, [role="dialog"]').count();
        if (!settingsOpen) errors.push(`settings missing ${theme}@${w}`);
        await page.goto(`${base}/?theme=${theme}&chat=1`);
        await page.waitForTimeout(Math.max(2500, 3000));
        const stale = await page.locator('.jz-stale-pill').count();
        if (w === 1440 && theme === 'light' && stale < 1) {
          // Threads panel should go stale after STALE_AFTER_S=2
          errors.push('expected Stale pill after stale env');
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
    stop();
  }
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('smoke ok');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
