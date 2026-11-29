import { expect, test } from '@playwright/test';
import { TODAY_URL } from './helpers';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('Today renders from the query string', async ({ page }) => {
    await page.goto(TODAY_URL);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Ghaziabad');
    await expect(page.getByRole('region', { name: 'Today at a glance' })).toContainText('PM2.5 now');
  });

  test('Mohalla drafts a message with a plain form post', async ({ page }) => {
    await page.goto('/mohalla');
    await page.getByLabel('Garbage burning').check();
    await page.getByLabel('Firm').check();
    await page.getByRole('button', { name: 'Draft message' }).click();
    await expect(page.getByRole('textbox', { name: 'WhatsApp message' })).toHaveValue(/garbage/i);
  });
});

test('security headers and a nonce-based CSP are sent', async ({ request }) => {
  const res = await request.get('/how-we-estimate');
  const headers = res.headers();
  expect(headers['content-security-policy']).toMatch(/script-src 'self' 'nonce-/);
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['cross-origin-opener-policy']).toBe('same-origin');
});

test('cross-site form posts and API calls are refused', async ({ request }) => {
  const form = await request.post('/mohalla?/draft', {
    headers: { origin: 'https://evil.example', 'content-type': 'application/x-www-form-urlencoded' },
    data: 'issue=leaf_burning&tone=polite&lang=en'
  });
  expect(form.status()).toBe(403);
  const api = await request.post('/api/poocho', {
    headers: { origin: 'https://evil.example' },
    data: { question: 'hello there', home: null, fixIds: [], lang: 'en' }
  });
  expect(api.status()).toBe(403);
});

test('oversized bodies are rejected with 413', async ({ request, baseURL }) => {
  const res = await request.post('/api/poocho', {
    data: JSON.stringify({ question: 'x'.repeat(6000) }),
    headers: { 'content-type': 'application/json', origin: baseURL ?? '' }
  });
  expect(res.status()).toBe(413);
});
