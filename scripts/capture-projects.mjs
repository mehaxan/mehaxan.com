// Captures screenshots of live project sites into src/assets/work/.
// Usage: node scripts/capture-projects.mjs   (re-run when a project's UI changes)
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const OUT = 'src/assets/work';

/** name → [url, viewport width, viewport height] */
const shots = {
  'alumni-hero': ['https://csediualumni.com/', 1440, 720],
  'alumni-registration': ['https://csediualumni.com/auth/register', 1280, 800],
  'alumni-payment': ['https://csediualumni.com/donations', 1280, 660],
  'donation-hero': ['https://swapnojatrafoundation.org/', 1280, 600],
};

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
for (const [name, [url, width, height]] of Object.entries(shots)) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.waitForTimeout(1500); // let entrance animations settle
  const png = await page.screenshot();
  await sharp(png).webp({ quality: 90 }).toFile(`${OUT}/${name}.webp`);
  await page.close();
  console.log(`${name} ← ${url}`);
}
await browser.close();
