import { expect, test } from '@playwright/test';
import { caption, card, clearCaption, glide, top } from './overlay';

const LIVE = 'aangan-598370845591.asia-south1.run.app';

test('Aangan demo: home-first air coach', async ({ page }) => {
  // 0:00 Title
  await page.goto('/today?lat=28.665&lon=77.439&place=Ghaziabad%2C%20Uttar%20Pradesh');
  await card(
    page,
    {
      title: 'Aangan',
      sub: 'Clean air starts at home',
      foot: 'PromptWars Challenge 6 · Urban Air Quality Assistant'
    },
    3500
  );

  // 0:04 The problem: outdoor air today
  await caption(
    page,
    'Winter smog in Ghaziabad today: live PM2.5, the WHO multiple and the one hour worth airing the house.',
    5000
  );
  await glide(page, 'text=Why it is bad today');
  await caption(
    page,
    'Aangan explains why the smog is stuck: cold, still air keeps the smoke near the ground.',
    4000
  );
  await glide(page, 'figure');
  await caption(
    page,
    'Most of what a family breathes in winter is indoor air. So Aangan starts from the home.',
    4000
  );

  // 0:22 Setup
  await page.goto('/setup');
  await caption(page, 'One-minute setup: where we live, who lives here, our rooms and habits.', 2500);
  await page
    .getByRole('combobox', { name: 'Your town or locality' })
    .pressSequentially('Ghaziabad', { delay: 90 });
  await page
    .getByRole('option', { name: /Ghaziabad/ })
    .first()
    .click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'More: Elders (over 60)' }).click();
  await page.getByLabel(/gets breathless on smoggy days/).check();
  await caption(page, 'My mother-in-law gets breathless on smoggy days, so her rooms come first.', 3000);
  await page.getByRole('button', { name: 'Next' }).click();
  await caption(page, 'A 2BHK: gas stove, daily agarbatti, a mosquito coil at night, broom sweeping.', 2500);
  await glide(page, 'text=Habits at home', 1800);
  await page.getByRole('button', { name: 'Save and see today' }).click();

  // 0:42 Today with the home
  await expect(page.getByRole('region', { name: 'Today at a glance' })).toBeVisible();
  await clearCaption(page);
  await page.waitForTimeout(1500);
  await glide(page, 'text=Three things that matter most today');
  await caption(
    page,
    'The three changes that matter most for this family today, each with its measured effect.',
    4500
  );

  // 0:52 Home floor plan
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'My home', exact: true })
    .click();
  await page.locator('button[data-room="kitchen-1"]').waitFor();
  await caption(
    page,
    'My home, room by room: estimated PM2.5 while each room is in use, from a tested indoor-air model.',
    5000
  );
  await page.locator('button[data-room="kitchen-1"]').click();
  await page.waitForTimeout(800);
  await page
    .locator('#room-sheet')
    .getByRole('checkbox', { name: /exhaust fan/ })
    .check();
  await caption(page, 'Kitchen: run the exhaust while cooking. The number drops instantly.', 3000);
  await page.locator('button[data-room="bedroom-1"]').click();
  await page.waitForTimeout(800);
  await page
    .locator('#room-sheet')
    .getByRole('checkbox', { name: /net or plug-in repellent/ })
    .check();
  await caption(page, 'Bedroom: a net instead of the coil makes it far safer for her tonight.', 3000);
  await top(page);
  await caption(page, 'The whole home, before and after the fixes I ticked.', 3000);
  await page.getByRole('button', { name: 'Explain my home' }).click();
  await page.getByText(/Written by Gemini|Written from templates/).waitFor({ timeout: 30_000 });
  await glide(page, 'text=Written by Gemini');
  await caption(page, 'Gemini explains the numbers for this household. It never makes up a number.', 5000);

  // 1:22 Swaps challenge
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Swaps', exact: true })
    .click();
  await caption(page, 'Sustainable swaps that fit this family, with the CO2 each one saves in a week.', 3500);
  const picks = page.getByRole('checkbox', { name: /^Pick / });
  for (const i of [0, 3, 4]) await picks.nth(i).check();
  await page.getByRole('button', { name: 'Start 7-day challenge' }).click();
  await page
    .getByRole('checkbox', { name: /, day 1$/ })
    .nth(0)
    .check();
  await page
    .getByRole('checkbox', { name: /, day 1$/ })
    .nth(1)
    .check();
  await caption(page, 'A 7-day challenge: tick each day, and watch the CO2 avoided add up.', 3500);

  // 1:35 Mohalla
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Mohalla', exact: true })
    .click();
  await caption(page, 'For the neighbourhood: a polite message about leaf burning, in Hindi.', 2500);
  await page.getByRole('radio', { name: 'Hindi' }).check();
  await page.getByRole('button', { name: 'Draft message' }).click();
  await page.getByRole('textbox', { name: 'WhatsApp message' }).waitFor({ timeout: 30_000 });
  await glide(page, '#wa-text', 1500);
  await caption(
    page,
    'Gemini drafts the WhatsApp message, a printable notice and a checklist for the society.',
    3500
  );
  await glide(page, '.board', 2500);

  // 1:52 Poocho
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Poocho', exact: true })
    .click();
  await caption(
    page,
    'Poocho answers questions by running the home model through Gemini function calling.',
    2500
  );
  await page.getByRole('button', { name: 'What if we stop the mosquito coil tonight?' }).click();
  await expect(page.getByRole('button', { name: 'Ask', exact: true })).toBeEnabled({ timeout: 30_000 });
  await clearCaption(page);
  await glide(page, '.suggest', 1200, 'start');
  await page.waitForTimeout(6500);
  await caption(
    page,
    'Gemini picked the right tool and quoted the tested model: the numbers are never invented.',
    4500
  );

  // 2:05 Hindi and the method
  await page.goto('/today?lat=28.665&lon=77.439&place=Ghaziabad%2C%20Uttar%20Pradesh&lang=hi');
  await caption(page, 'पूरा ऐप हिंदी में भी: बुज़ुर्गों और परिवार के हर सदस्य के लिए।', 3500);
  await page.goto('/how-we-estimate?lang=en');
  await caption(
    page,
    'Every number is explained: the formula, the constants and the limits. Keyboard and screen-reader friendly.',
    4000
  );

  // 2:14 End card
  await clearCaption(page);
  await card(
    page,
    {
      title: 'Aangan',
      sub: 'Gemini on Vertex AI · Cloud Run · SvelteKit',
      foot: LIVE
    },
    3500
  );
});
