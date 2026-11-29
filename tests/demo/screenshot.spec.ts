import { test } from '@playwright/test';

/** Captures the README screenshot of the floor plan (PNG; converted to WebP before committing). */
test('floor plan screenshot', async ({ page }) => {
  await page.addInitScript(() => {
    const home = {
      version: 1,
      place: { name: 'Ghaziabad, Uttar Pradesh', lat: 28.665, lon: 77.439 },
      people: { adults: 2, children: 1, elders: 1, pets: true, sensitiveMember: true },
      rooms: [
        { id: 'kitchen-1', type: 'kitchen', sizeM2: 8, hasWindow: true, hasExhaust: true },
        { id: 'living-1', type: 'living', sizeM2: 18, hasWindow: true, hasExhaust: false },
        { id: 'bedroom-1', type: 'bedroom', sizeM2: 12, hasWindow: true, hasExhaust: false },
        { id: 'bedroom-2', type: 'bedroom', sizeM2: 8, hasWindow: true, hasExhaust: false },
        { id: 'puja-1', type: 'puja', sizeM2: 8, hasWindow: false, hasExhaust: false }
      ],
      habits: {
        incense: 'daily',
        mosquitoCoil: true,
        smokingIndoors: false,
        candles: false,
        broomSweeping: true,
        cookingFuel: 'lpg',
        chimney: false,
        purifierRoomId: null,
        purifierCadr: 250
      },
      travel: { mode: 'car', kmPerDay: 28, daysPerWeek: 5 }
    };
    localStorage.setItem('aangan.home.v1', JSON.stringify(home));
    localStorage.setItem('aangan.fixes.v1', JSON.stringify(['coilToNet:bedroom-1', 'runExhaust:kitchen-1']));
  });
  await page.goto('/home');
  await page.locator('button[data-room="bedroom-1"]').click();
  await page.locator('#room-sheet').waitFor();
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'demo-output/floor-plan.png', fullPage: false });
});
