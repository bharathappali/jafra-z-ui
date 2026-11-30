#!/usr/bin/env node
/** axe WCAG 2.2 AA check against the running dev server. */
import { chromium } from 'playwright';
import axeCore from 'axe-core';

const SCREENS = [
  { id: 'incidents', path: '/?page=incidents' },
  { id: 'charts', path: '/?page=charts' },
  { id: 'settings', path: '/?settings=1' },
  { id: 'kusma', path: '/?chat=1' },
];

const base = process.env.JZ_AXE_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: process.env.JZ_PW_CHANNEL || undefined }).catch(
  () => chromium.launch(),
);
let failed = 0;
try {
  for (const dark of [false, true]) {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 900 },
        colorScheme: dark ? 'dark' : 'light',
      });
      for (const screen of SCREENS) {
        const url = new URL(screen.path, base);
        if (dark) url.searchParams.set('theme', 'dark');
        await page.goto(url.toString(), { waitUntil: 'domcontentloaded' }).catch(() => {});
        await page.addScriptTag({ content: axeCore.source });
        const results = await page.evaluate(async () => {
          // eslint-disable-next-line no-undef
          return axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
        });
        if (results.violations.length) {
          failed += results.violations.length;
          console.error(`FAIL ${screen.id} ${width}${dark ? ' dark' : ''}`);
          for (const v of results.violations) {
            console.error(`  ${v.id}: ${v.help} (${v.nodes.length} nodes)`);
          }
        } else {
          console.log(`ok ${screen.id} ${width}${dark ? ' dark' : ''} — no violations`);
        }
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
