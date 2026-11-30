#!/usr/bin/env node
/**
 * Playwright smoke: mocks + Vite on free ports.
 * Checks light/dark at 1440, 1100, 390 (FIX-PLAN T14 / FIX-PLAN-2 R2).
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

async function gotoReady(page, url, readySelector) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(readySelector, { timeout: 45_000 });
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
    TOOL_DELAY_MS: '200',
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

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch {
    // Prefer bundled Chromium; fall back to system Chrome when playwright browsers are missing.
    browser = await chromium.launch({ headless: true, channel: 'chrome' });
  }
  const errors = [];
  try {
    for (const theme of ['light', 'dark']) {
      for (const [w, h] of [[1440, 900], [1100, 800], [390, 844]]) {
        const page = await browser.newPage({ viewport: { width: w, height: h } });
        page.on('pageerror', (e) => errors.push(`${theme}@${w}: ${e.message}`));
        page.on('console', (msg) => {
          const type = msg.type();
          if (type !== 'error' && type !== 'warning') return;
          const text = msg.text();
          const loc = msg.location?.()?.url || '';
          // Stale demo 503s; favicon/sourcemap noise.
          if (/Can't get DOM width or height|Download the React DevTools|status of 503|Failed to load resource:.*503|favicon\.ico|status of 404/i.test(`${text} ${loc}`)) return;
          errors.push(`${theme}@${w} console.${type}: ${text}${loc ? ` @ ${loc}` : ''}`);
        });

        await gotoReady(page, `${base}/?theme=${theme}`, '.jz-sev');
        const expectY = w <= 1100 ? 8 : 10;
        const top = await page.locator('.jz-topbar').boundingBox();
        if (!top || Math.abs(top.y - expectY) > 5) {
          errors.push(`topbar y=${top?.y} expected ~${expectY} at ${w} ${theme}`);
        }

        // Settings from ?settings=1
        await gotoReady(page, `${base}/?theme=${theme}&settings=1`, '.jz-settings-body, [role="dialog"]');
        if (!(await page.locator('.jz-settings-body, [role="dialog"]').count())) {
          errors.push(`settings missing ?settings=1 ${theme}@${w}`);
        }
        await page.keyboard.press('Escape');

        // Settings from gear
        await gotoReady(page, `${base}/?theme=${theme}`, '.jz-sev');
        const gear = page.getByRole('button', { name: /settings/i }).first();
        if (await gear.count()) {
          await gear.click();
          await page.waitForSelector('.jz-settings-body, [role="dialog"]', { timeout: 10_000 });
          await page.keyboard.press('Escape');
        } else {
          errors.push(`settings gear missing ${theme}@${w}`);
        }

        // Charts
        await gotoReady(page, `${base}/?theme=${theme}&page=charts`, '.jz-charts, .jz-page');
        if (!(await page.locator('.jz-charts, [class*="chart"]').count()) && !(await page.getByRole('heading', { name: /chart/i }).count())) {
          errors.push(`charts page blank ${theme}@${w}`);
        }

        // Evidence (open first available evidence button if present)
        await gotoReady(page, `${base}/?theme=${theme}`, '.jz-sev');
        const evidenceBtn = page.getByRole('button', { name: /stack frames|evidence|where in code|Show evidence/i }).first();
        if (await evidenceBtn.count()) {
          await evidenceBtn.focus();
          await evidenceBtn.click();
          await page.waitForSelector('.jz-evidence, .jz-evidence-dialog', { timeout: 10_000 }).catch(() => null);
          const framesTab = page.getByRole('radio', { name: /frames/i }).or(page.getByText('Frames', { exact: true }));
          const flameTab = page.getByRole('radio', { name: /flame/i }).or(page.getByText('Flame', { exact: true }));
          if (await framesTab.count()) await framesTab.first().click();
          if (await flameTab.count()) await flameTab.first().click();
          await page.keyboard.press('Escape');
          await page.waitForTimeout(200);
        }

        // KUSMA tool then answer
        await gotoReady(page, `${base}/?theme=${theme}&chat=1`, '.jz-kusma, .jz-sev');
        const composer = page.getByPlaceholder(/ask kusma/i).or(page.locator('textarea')).first();
        if (await composer.count()) {
          await composer.fill('What is wrong with this JVM?');
          await page.keyboard.press('Enter');
          await page.waitForTimeout(400);
          const toolish = await page.locator('[class*="tool"], .jz-kusma').innerText().catch(() => '');
          await page.waitForTimeout(1200);
          const paneText = await page.locator('.jz-kusma').innerText().catch(() => '');
          if (w === 1440 && theme === 'light' && !/summary|allocation|answer|jvm|tool|writing/i.test(`${toolish}\n${paneText}`)) {
            errors.push(`kusma no tool/answer text ${theme}@${w}`);
          }
        }

        // Stale pill
        if (w === 1440 && theme === 'light') {
          await gotoReady(page, `${base}/?theme=${theme}`, '.jz-sev');
          await page.waitForTimeout(3500);
          const stale = await page.locator('.jz-stale-pill').count();
          if (stale < 1) errors.push('expected Stale pill after stale env');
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
