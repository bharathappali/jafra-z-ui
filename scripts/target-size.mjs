#!/usr/bin/env node
/** Measure pointer targets in the banner (≥ 24×24 CSS px). */
import { chromium } from 'playwright';

const base = process.env.JZ_TARGET_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch();
let failed = 0;
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    const small = await page.evaluate(() => {
      const banner = document.querySelector('[role="banner"]');
      if (!banner) return [{ reason: 'no banner' }];
      return [...banner.querySelectorAll('button, a, [role="button"]')]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { name: el.getAttribute('aria-label') || el.textContent?.trim()?.slice(0, 40), w: r.width, h: r.height };
        })
        .filter((t) => t.w < 24 || t.h < 24);
    });
    if (small.length) {
      failed += small.length;
      console.error(`FAIL ${width}px`, small);
    } else {
      console.log(`ok ${width}px — all banner targets ≥ 24`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
