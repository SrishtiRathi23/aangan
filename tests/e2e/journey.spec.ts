import { expect, test } from '@playwright/test';
import { withSavedHome } from './helpers';

test('first visit: setup → Today → Home fix → Swaps challenge → Mohalla → Poocho', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/setup$/);

  // Step 1: where
  await page.getByRole('combobox', { name: 'Your town or locality' }).fill('Ghaziabad');
  await page
    .getByRole('option', { name: /Ghaziabad/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Next' }).click();

  // Step 2: who
  await page.getByRole('button', { name: 'More: Elders (over 60)' }).click();
  await page.getByLabel(/gets breathless on smoggy days/).check();
  await page.getByRole('button', { name: 'Next' }).click();

  // Step 3: home (defaults are a typical 2BHK)
  await expect(page.getByRole('heading', { name: /Step 3 of 3/ })).toBeVisible();
  await page.getByRole('button', { name: 'Save and see today' }).click();

  // Today
  await expect(page).toHaveURL(/\/today\?lat=/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ghaziabad');
  await expect(page.getByRole('region', { name: 'Today at a glance' })).toContainText('WHO guideline');
  await expect(page.getByRole('heading', { name: 'Three things that matter most today' })).toBeVisible();

  // Home: open a bedroom and tick the coil fix
  await page.getByRole('link', { name: /My home/ }).click();
  const bedroom = page.locator('button[data-room="bedroom-1"]');
  await bedroom.click();
  const sheet = page.locator('#room-sheet');
  await expect(sheet).toBeVisible();
  const before = await bedroom.textContent();
  await sheet.getByRole('checkbox', { name: /net or plug-in repellent/ }).check();
  await expect(bedroom).toContainText(/was \d+/);
  expect(await bedroom.textContent()).not.toBe(before);
  await expect(page.getByText(/Whole home: \d+ → \d+ µg\/m³/)).toBeVisible();

  // Swaps: pick three, start, tick day 1
  await page.getByRole('link', { name: /Swaps/ }).click();
  const picks = page.getByRole('checkbox', { name: /^Pick / });
  for (const i of [0, 1, 2]) await picks.nth(i).check();
  await page.getByRole('button', { name: 'Start 7-day challenge' }).click();
  await page
    .getByRole('checkbox', { name: /, day 1$/ })
    .first()
    .check();
  await expect(page.getByText(/CO2 avoided so far: [\d.]+ kg/)).toBeVisible();

  // Mohalla: draft a polite Hindi message
  await page.getByRole('link', { name: /Mohalla/ }).click();
  await page.getByRole('radio', { name: 'Hindi' }).check();
  await page.getByRole('button', { name: 'Draft message' }).click();
  await expect(page.getByRole('textbox', { name: 'WhatsApp message' })).toHaveValue(/पत्ते/);
  await expect(page.getByRole('heading', { name: 'Five things the society can do' })).toBeVisible();

  // Poocho: ask a suggested question (AI off → model-based answer)
  await page.getByRole('link', { name: /Poocho/ }).click();
  await page.getByRole('button', { name: 'What if we stop the mosquito coil tonight?' }).click();
  await expect(page.locator('.answer')).toContainText('µg/m³');
});

test('language switch turns the whole UI to Hindi and sets lang="hi"', async ({ page }) => {
  await withSavedHome(page);
  await page.goto('/how-we-estimate');
  await page.getByRole('link', { name: /Switch to Hindi/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('हम अनुमान कैसे लगाते हैं');
});

test('clear my data removes the saved home', async ({ page }) => {
  await withSavedHome(page);
  await page.goto('/how-we-estimate');
  await page.getByRole('button', { name: 'Clear my data' }).click();
  await expect(page.getByRole('status')).toHaveText('Your data was removed from this browser.');
  expect(await page.evaluate(() => localStorage.getItem('aangan.home.v1'))).toBeNull();
});
