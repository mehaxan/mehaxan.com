import { expect, test } from '@playwright/test';
import { crawl } from './crawl';

test('every linked page renders correctly', async ({ page, request }) => {
  const routes = await crawl(request);
  expect(routes).toEqual(expect.arrayContaining(['/', '/work', '/writing', '/about', '/contact']));

  for (const route of routes) {
    await test.step(route, async () => {
      const response = await page.goto(route);
      expect(response?.status(), `${route} status`).toBe(200);
      // Count the page's own headings, not ones inside third-party shadow DOM (e.g. Cal.com).
      const h1s = await page.evaluate(() => document.querySelectorAll('h1').length);
      expect(h1s, `${route} has one h1`).toBe(1);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${route} has no horizontal scroll`).toBeLessThanOrEqual(0);

      const imagesWithoutAlt = await page.locator('img:not([alt])').count();
      expect(imagesWithoutAlt, `${route} images have alt`).toBe(0);

      // External links open in a new tab safely (SRS FR-11).
      const external = page.locator('a[href^="http"]');
      for (const link of await external.all()) {
        const href = await link.getAttribute('href');
        if (href?.startsWith('https://mehaxan.com')) continue;
        await expect(link, `${route} ${href}`).toHaveAttribute('target', '_blank');
        await expect(link, `${route} ${href}`).toHaveAttribute('rel', 'noopener noreferrer');
      }

      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    });
  }
});

test('unknown routes return the 404 page', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText("This page doesn't exist.");
});

test('trailing slashes redirect to the canonical URL', async ({ request }) => {
  const response = await request.get('/work/', { maxRedirects: 0 });
  expect(response.status()).toBe(301);
  expect(response.headers()['location']).toMatch(/\/work$/);
});

test('responses carry security headers', async ({ request }) => {
  for (const path of ['/', '/favicon.svg', '/api/contact']) {
    const headers = (await request.get(path)).headers();
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  }
});

test('skip link moves focus to main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await skip.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('header marks the current page', async ({ page }) => {
  await page.goto('/work');
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('feeds and sitemap are published', async ({ request }) => {
  const rss = await request.get('/rss.xml');
  expect(rss.status()).toBe(200);
  expect(await rss.text()).toContain('<rss');

  const sitemap = await request.get('/sitemap-0.xml');
  const xml = await sitemap.text();
  expect(xml).toContain('/work</loc>');
  expect(xml).not.toContain('/404');
  expect(xml).not.toContain('/contact/sent');

  const og = await request.get('/og/default.png');
  expect(og.headers()['content-type']).toBe('image/png');
});

test('page layout above the fold does not depend on web fonts (no CLS on font swap)', async ({
  browser,
}) => {
  for (const path of ['/', '/work', '/writing', '/about', '/contact']) {
    const tops: number[] = [];
    for (const blockFonts of [true, false]) {
      const page = await browser.newPage({ viewport: { width: 412, height: 823 } });
      if (blockFonts) await page.route(/\.woff2?$/, (route) => route.abort());
      await page.route(/cal\.com|challenges\.cloudflare\.com/, (route) => route.abort());
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      tops.push(await page.locator('main').evaluate((el) => el.getBoundingClientRect().top));
      await page.close();
    }
    expect(tops[0], `${path} main starts at the same y with and without web fonts`).toBe(tops[1]);
  }
});
