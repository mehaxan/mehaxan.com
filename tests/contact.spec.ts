import { expect, test } from '@playwright/test';

// The test server runs with CONTACT_DRY_RUN=true and Cloudflare's always-pass Turnstile secret.
const valid = {
  name: 'Ada Founder',
  email: 'ada@example.com',
  message: 'I want to add an AI assistant to my booking app.',
  stage: 'Live product',
  budget: '$5k – $15k',
  company: '',
  turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
};
const json = { Accept: 'application/json' };

test.describe('POST /api/contact', () => {
  test('accepts a valid message', async ({ request }) => {
    const res = await request.post('/api/contact', { data: valid, headers: json });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  test('rejects invalid fields with per-field errors', async ({ request }) => {
    const res = await request.post('/api/contact', {
      data: { ...valid, name: '', email: 'not-an-email', message: 'short' },
      headers: json,
    });
    expect(res.status()).toBe(422);
    const body = await res.json();
    expect(Object.keys(body.errors).sort()).toEqual(['email', 'message', 'name']);
  });

  test('rejects messages over 5,000 characters', async ({ request }) => {
    const res = await request.post('/api/contact', {
      data: { ...valid, message: 'x'.repeat(5001) },
      headers: json,
    });
    expect(res.status()).toBe(422);
  });

  test('rejects a missing Turnstile token', async ({ request }) => {
    const res = await request.post('/api/contact', {
      data: { ...valid, turnstileToken: '' },
      headers: json,
    });
    expect(res.status()).toBe(403);
  });

  test('quietly drops honeypot submissions', async ({ request }) => {
    const res = await request.post('/api/contact', {
      data: { ...valid, company: 'Spam Inc', turnstileToken: '' },
      headers: json,
    });
    expect(res.status()).toBe(200);
  });

  test('handles a no-JS form post with a redirect', async ({ request }) => {
    const ok = await request.post('/api/contact', {
      form: { ...valid, 'cf-turnstile-response': valid.turnstileToken },
      maxRedirects: 0,
    });
    expect(ok.status()).toBe(303);
    expect(ok.headers()['location']).toMatch(/\/contact\/sent$/);

    const bad = await request.post('/api/contact', {
      form: { ...valid, email: 'x' },
      maxRedirects: 0,
    });
    expect(bad.headers()['location']).toMatch(/\/contact\/error$/);
  });

  test('only accepts POST', async ({ request }) => {
    expect((await request.get('/api/contact')).status()).toBe(405);
  });
});

test.describe('contact form', () => {
  test.beforeEach(async ({ page }) => {
    // Keep third-party widgets out of UI tests; the API tests cover the server.
    await page.route(/cal\.com|challenges\.cloudflare\.com/, (route) => route.abort());
    await page.goto('/contact');
  });

  test('shows inline errors without sending', async ({ page }) => {
    let sent = false;
    await page.route('**/api/contact', (route) => {
      sent = true;
      return route.abort();
    });
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.locator('#name-error')).toHaveText('Please enter your name.');
    await expect(page.getByLabel('Your name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Your name')).toBeFocused();
    expect(sent).toBe(false);
  });

  test('shows a success message without reloading', async ({ page }) => {
    await page.route('**/api/contact', (route) => route.fulfill({ json: { ok: true } }));
    await page.getByLabel('Your name').fill(valid.name);
    await page.getByLabel('Email').fill(valid.email);
    await page.getByLabel('What are you building?').fill(valid.message);
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(
      page.getByRole('heading', { name: 'Thanks, your message is on its way.' }),
    ).toBeVisible();
    await expect(page.locator('form[data-contact-form]')).toBeHidden();
  });

  test('shows server errors next to the fields', async ({ page }) => {
    await page.route('**/api/contact', (route) =>
      route.fulfill({
        status: 422,
        json: {
          ok: false,
          message: 'Please fix the highlighted fields.',
          errors: { email: 'Bad email.' },
        },
      }),
    );
    await page.getByLabel('Your name').fill(valid.name);
    await page.getByLabel('Email').fill(valid.email);
    await page.getByLabel('What are you building?').fill(valid.message);
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.locator('#email-error')).toHaveText('Bad email.');
    await expect(page.getByRole('alert').filter({ hasText: 'highlighted' })).toBeVisible();
  });

  test('falls back to a Cal.com link when the embed is blocked', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Book on Cal.com' })).toBeVisible();
  });

  test('FAQ items open from the keyboard', async ({ page }) => {
    const summary = page.locator('summary').first();
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('details').first()).toHaveAttribute('open', '');
  });
});
