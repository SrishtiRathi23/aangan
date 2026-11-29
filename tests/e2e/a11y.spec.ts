import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { TODAY_URL, withSavedHome } from './helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
}

const ROUTES = ['/setup', TODAY_URL, '/home', '/swaps', '/mohalla', '/poocho', '/how-we-estimate'];

for (const route of ROUTES) {
  test(`axe: ${route} has no WCAG 2.2 AA violations`, async ({ page }) => {
    await withSavedHome(page);
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoViolations(page);
  });
}

test('axe: Home with the room sheet open', async ({ page }) => {
  await withSavedHome(page);
  await page.goto('/home');
  await page.getByRole('button', { name: /^Kitchen \d/ }).click();
  await expect(page.locator('#room-sheet')).toBeVisible();
  await expectNoViolations(page);
});

test('axe: Today in Hindi', async ({ page }) => {
  await withSavedHome(page);
  await page.goto(`${TODAY_URL}&lang=hi`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expectNoViolations(page);
});

test('keyboard: skip link and floor plan rooms are reachable by Tab', async ({ page }) => {
  await withSavedHome(page);
  await page.goto('/home');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  const kitchen = page.getByRole('button', { name: /^Kitchen \d/ });
  await kitchen.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Kitchen', level: 2 })).toBeFocused();
});

test.describe('320 px wide', () => {
  test.use({ viewport: { width: 320, height: 720 } });

  for (const route of ROUTES) {
    test(`no horizontal page scroll on ${route}`, async ({ page }) => {
      await withSavedHome(page);
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test('top navigation marks the current page', async ({ page }) => {
  await withSavedHome(page);
  await page.goto('/swaps');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Swaps' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current', 'page');
});
