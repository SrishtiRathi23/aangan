import type { Page } from '@playwright/test';

/** A saved home, as the setup flow stores it in localStorage. */
export const SAVED_HOME = {
  version: 1,
  place: { name: 'Ghaziabad, Uttar Pradesh', lat: 28.665, lon: 77.439 },
  people: { adults: 2, children: 1, elders: 1, pets: true, sensitiveMember: true },
  rooms: [
    { id: 'kitchen-1', type: 'kitchen', sizeM2: 8, hasWindow: true, hasExhaust: true },
    { id: 'living-1', type: 'living', sizeM2: 18, hasWindow: true, hasExhaust: false },
    { id: 'bedroom-1', type: 'bedroom', sizeM2: 12, hasWindow: true, hasExhaust: false },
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

export const TODAY_URL = '/today?lat=28.665&lon=77.439&place=Ghaziabad%2C%20Uttar%20Pradesh';

/** Start the page with a saved home (skips the setup flow). */
export async function withSavedHome(page: Page): Promise<void> {
  await page.addInitScript((home) => {
    localStorage.setItem('aangan.home.v1', JSON.stringify(home));
  }, SAVED_HOME);
}
