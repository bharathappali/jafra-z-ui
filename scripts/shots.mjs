#!/usr/bin/env node
/** Playwright screenshot helper (dev only). Output is git-ignored. */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCREENS = [
  { id: 'incidents', path: '/?page=incidents' },
  { id: 'charts', path: '/?page=charts' },
  { id: 'settings', path: '/?settings=1' },
  { id: 'kusma', path: '/?chat=1' },
  { id: 'topbar-port', path: '/?page=incidents', crop: { x: 0, y: 0, width: 1440, height: 90 } },
];

const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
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
        await page.goto(url.toString(), { waitUntil: 'networkidle' }).catch(() => page.goto(url.toString()));
        const file = join(outDir, `${screen.id}-${vp.name}${dark ? '-dark' : ''}.png`);
        await page.screenshot({ path: file, clip: screen.crop, fullPage: !screen.crop });
        console.log('wrote', file);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
