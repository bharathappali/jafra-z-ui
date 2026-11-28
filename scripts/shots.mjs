#!/usr/bin/env node
/** Playwright screenshot helper (dev only). Output is git-ignored. */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
  process.exit(0);
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'do_not_commit', 'shots');
mkdirSync(outDir, { recursive: true });

const base = process.env.JZ_SHOTS_URL || 'http://127.0.0.1:5173';
const { chromium } = await import('playwright');
const browser = await chromium.launch();
try {
  for (const dark of [false, true]) {
    for (const vp of VIEWPORTS) {
      const page = await browser.newPage({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: dark ? 'dark' : 'light',
      });
      for (const screen of SCREENS) {
        const url = new URL(screen.path, base);
        if (dark) url.searchParams.set('theme', 'dark');
        await page.goto(url.toString(), { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.jz-app', { timeout: 30_000 }).catch(() => null);
        if (screen.waitMs) await page.waitForTimeout(screen.waitMs);
        const clip = screen.crop
          ? { ...screen.crop, width: Math.min(screen.crop.width, vp.width) }
          : undefined;
        const file = join(outDir, `r10-${screen.id}-${vp.name}${dark ? '-dark' : ''}.png`);
        await page.screenshot({ path: file, clip, fullPage: !clip });
        console.log('wrote', file);
      }

      // Evidence: open if possible
      await page.goto(`${base}/?page=incidents${dark ? '&theme=dark' : ''}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.jz-sev', { timeout: 30_000 }).catch(() => null);
      const ev = page.getByRole('button', { name: /stack frames|evidence|Show evidence/i }).first();
      if (await ev.count()) {
        await ev.click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: join(outDir, `r10-evidence-frames-${vp.name}${dark ? '-dark' : ''}.png`) });
        const flame = page.getByText('Flame', { exact: true }).first();
        if (await flame.count()) {
          await flame.click();
          await page.waitForTimeout(600);
          await page.screenshot({ path: join(outDir, `r10-evidence-flame-${vp.name}${dark ? '-dark' : ''}.png`) });
        }
        await page.keyboard.press('Escape');
      }

      // Picker open
      const pick = page.locator('.jz-ident-btn').first();
      if (await pick.count()) {
        await pick.click();
        await page.waitForTimeout(300);
        await page.screenshot({ path: join(outDir, `r10-picker-${vp.name}${dark ? '-dark' : ''}.png`) });
        await page.keyboard.press('Escape');
      }

      await page.close();
    }
  }
} finally {
  await browser.close();
}
