import { expect, test } from '@playwright/test';

test.describe('Use my location, allowed', () => {
  test.use({ permissions: ['geolocation'], geolocation: { latitude: 28.66, longitude: 77.45 } });

  test('picks the device location and continues to step 2', async ({ page }) => {
    await page.goto('/setup');
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.getByText('Chosen: My location')).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('heading', { name: /Step 2 of 3/ })).toBeVisible();
  });
});

test.describe('Use my location, not allowed', () => {
  test('explains that location is blocked for this site and what to do', async ({ page }) => {
    await page.goto('/setup');
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.getByText(/Location is blocked for this site\. Allow it from the icon/)).toBeVisible();
  });
});
