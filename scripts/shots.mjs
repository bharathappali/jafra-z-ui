#!/usr/bin/env node
/** Playwright screenshot helper (dev only). Output is git-ignored. FIX-PLAN-3 F12. */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PREFIX = process.env.JZ_SHOTS_PREFIX || 'f3';

const SCREENS = [
  { id: 'dashboard', path: '/?page=incidents' },
  { id: 'charts', path: '/?page=charts' },
  { id: 'settings', path: '/?settings=1' },
  { id: 'kusma', path: '/?chat=1' },
  { id: 'stale', path: '/?page=incidents', waitMs: 3500 },
  { id: 'topbar', path: '/?page=incidents', crop: { x: 0, y: 0, width: 1680, height: 90 } },
];

const VIEWPORTS = [
  { name: '1680', width: 1680, height: 1050 },
  { name: '1440', width: 1440, height: 900 },
  { name: '1100', width: 1100, height: 800 },
  { name: '390', width: 390, height: 844 },
];

if (process.argv.includes('--list')) {
  for (const s of SCREENS) console.log(s.id, s.path);
  console.log('(also: incident-detail, evidence-frames, evidence-flame, picker, kusma-midrun, kusma-answered)');
  process.exit(0);
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'do_not_commit', 'shots');
mkdirSync(outDir, { recursive: true });

const base = process.env.JZ_SHOTS_URL || 'http://127.0.0.1:5173';
const { chromium } = await import('playwright');
const browser = await chromium.launch({ channel: process.env.JZ_PW_CHANNEL || undefined }).catch(
  () => chromium.launch(),
);
try {
  for (const dark of [false, true]) {
    for (const vp of VIEWPORTS) {
      const page = await browser.newPage({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: dark ? 'dark' : 'light',
      });
      const darkQ = dark ? '&theme=dark' : '';
      const shot = async (id, clip) => {
        const file = join(outDir, `${PREFIX}-${id}-${vp.name}${dark ? '-dark' : ''}.png`);
        await page.screenshot({ path: file, clip, fullPage: !clip });
        console.log('wrote', file);
      };

      for (const screen of SCREENS) {
        const url = new URL(screen.path, base);
        if (dark) url.searchParams.set('theme', 'dark');
        await page.goto(url.toString(), { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.jz-app', { timeout: 30_000 }).catch(() => null);
        if (screen.waitMs) await page.waitForTimeout(screen.waitMs);
        const clip = screen.crop
          ? { ...screen.crop, width: Math.min(screen.crop.width, vp.width) }
          : undefined;
        await shot(screen.id, clip);
      }

      // Incident detail (select first list row if present)
      await page.goto(`${base}/?page=incidents${darkQ}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.jz-inc-list', { timeout: 30_000 }).catch(() => null);
      const row = page.locator('.jz-inc-list [role="listitem"], .jz-inc-list li, .jz-inc-list .astryx-list-item').first();
      if (await row.count()) {
        await row.click({ force: true }).catch(() => null);
        await page.waitForTimeout(500);
        await shot('incident-detail');
      }

      // Evidence: open if possible
      const ev = page.getByRole('button', { name: /Stack frames and flame graph/i }).first();
      if (await ev.count()) {
        await ev.click();
        await page.waitForTimeout(600);
        await shot('evidence-frames');
        const flame = page.getByRole('tab', { name: /Flame/i }).or(page.getByText('Flame', { exact: true })).first();
        if (await flame.count()) {
          await flame.click();
          await page.waitForTimeout(700);
          await shot('evidence-flame');
        }
        await page.keyboard.press('Escape');
      }

      // Picker open
      const pick = page.locator('.jz-ident-btn').first();
      if (await pick.count()) {
        await pick.click();
        await page.waitForTimeout(300);
        await shot('picker');
        await page.keyboard.press('Escape');
      }

      // KUSMA mid-run + answered (needs TOOL_DELAY_MS / TOOL_EXEC_DELAY_MS on mocks)
      await page.goto(`${base}/?chat=1${darkQ}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#jz-kusma', { timeout: 30_000 }).catch(() => null);
      const starter = page.locator('#jz-kusma button').filter({ hasText: /./ }).first();
      if (await starter.count()) {
        await starter.click().catch(() => null);
        await page.waitForTimeout(800);
        await shot('kusma-midrun');
        await page.waitForTimeout(Number(process.env.JZ_KUSMA_WAIT_MS || 6000));
        await shot('kusma-answered');
      }

      await page.close();
    }
  }
} finally {
  await browser.close();
}
