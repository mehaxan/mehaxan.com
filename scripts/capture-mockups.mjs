/**
 * Re-renders the mockup artboards in docs/mockups/src/*.html at exactly 1440px and 390px
 * (Chrome windows can't go below ~500px, so DevTools captures were too wide on mobile).
 * Fonts are injected from @fontsource so the render matches the original.
 *
 *   node scripts/capture-mockups.mjs
 */
import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const src = resolve('docs/mockups/src');
const font = (pkg, file) =>
  pathToFileURL(resolve('node_modules/@fontsource', pkg, 'files', file)).href;
const faces = [
  ['Hanken Grotesk', 'hanken-grotesk', [400, 500, 600], 'normal'],
  ['Schibsted Grotesk', 'schibsted-grotesk', [500, 600, 700], 'normal'],
  ['Schibsted Grotesk', 'schibsted-grotesk', [600], 'italic'],
]
  .flatMap(([family, pkg, weights, style]) =>
    weights.map(
      (w) =>
        `@font-face{font-family:'${family}';font-weight:${w};font-style:${style};src:url(${font(pkg, `${pkg}-latin-${w}-${style}.woff2`)}) format('woff2');}`,
    ),
  )
  .join('\n');

const browser = await chromium.launch();
for (const file of (await readdir(src)).filter((f) => f.endsWith('.html'))) {
  const name = file.replace('.html', '');
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
    await page.route(/^https?:/, (route) => route.abort());
    await page.goto(pathToFileURL(join(src, file)).href);
    await page.addStyleTag({ content: faces });
    await page.evaluate(() => document.fonts.ready);
    const shot = await page.screenshot({ fullPage: true });
    await sharp(shot).webp({ quality: 80 }).toFile(`docs/mockups/${name}-${width}.webp`);
    console.log(`${name}-${width}`);
    await page.close();
  }
}
await browser.close();
