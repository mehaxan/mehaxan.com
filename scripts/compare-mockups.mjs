/**
 * Visual review against the mockup. Screenshots each page of a running server at
 * 1440px and 390px and writes side-by-side images (build | mockup) to test-results/compare/.
 *
 *   PREVIEW_ALL=1 pnpm build && pnpm start   # in one terminal
 *   node scripts/compare-mockups.mjs [baseUrl]
 */
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const base = process.argv[2] ?? 'http://localhost:4321';
const pages = {
  home: '/',
  work: '/work',
  'case-study': '/work/alumni-platform',
  writing: '/writing',
  post: '/writing/three-questions-before-a-chatbot',
  about: '/about',
  contact: '/contact',
  videos: '/videos',
};
const out = 'test-results/compare';
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
for (const width of [1440, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  // Keep third-party embeds out of the comparison.
  await page.route(/cal\.com|challenges\.cloudflare\.com/, (route) => route.abort());
  for (const [name, path] of Object.entries(pages)) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
    const shot = await page.screenshot({ fullPage: true });
    const panel = 720;
    const [a, b] = await Promise.all(
      [shot, `docs/mockups/${name}-${width}.webp`].map((src) =>
        sharp(src)
          .resize({ width: width === 390 ? 390 : panel })
          .toBuffer({ resolveWithObject: true }),
      ),
    );
    const w = a.info.width;
    const height = Math.max(a.info.height, b.info.height);
    await sharp({ create: { width: w * 2 + 16, height, channels: 3, background: '#ff00ff' } })
      .composite([
        { input: a.data, left: 0, top: 0 },
        { input: b.data, left: w + 16, top: 0 },
      ])
      .webp({ quality: 60 })
      .toFile(`${out}/${name}-${width}.webp`);
    console.log(`${name}-${width}: build ${a.info.height}px, mockup ${b.info.height}px`);
  }
  await page.close();
}
await browser.close();
