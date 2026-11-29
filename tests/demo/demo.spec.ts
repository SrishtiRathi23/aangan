import { expect, test, type Page } from '@playwright/test';

/** Show a caption bar at the bottom of the page (the voiceover text from the PRD storyboard). */
async function caption(page: Page, text: string, holdMs = 4000) {
  await page.evaluate((line) => {
    let bar = document.getElementById('demo-caption');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'demo-caption';
      Object.assign(bar.style, {
        position: 'fixed',
        left: '50%',
        bottom: '84px',
        transform: 'translateX(-50%)',
        maxWidth: '900px',
        padding: '12px 20px',
        background: 'rgba(24, 33, 31, 0.92)',
        color: '#fff',
        font: '600 20px/1.4 system-ui, sans-serif',
        borderRadius: '4px',
        zIndex: '100',
        textAlign: 'center'
      });
      document.body.appendChild(bar);
    }
    bar.textContent = line;
  }, text);
  await page.waitForTimeout(holdMs);
}

async function scrollTo(page: Page, selector: string) {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
}

test('Aangan demo: home-first air coach', async ({ page }) => {
  // 0:00 Today outdoors
  await page.goto('/today?lat=28.665&lon=77.439&place=Ghaziabad%2C%20Uttar%20Pradesh');
  await caption(
    page,
    'Outside, the air is many times the WHO limit. But how bad is it inside my home?',
    6000
  );

  // 0:12 Setup
  await page.goto('/setup');
  await caption(page, 'I describe my home once: where, who lives here, how we cook and what we burn.', 3000);
  await page
    .getByRole('combobox', { name: 'Your town or locality' })
    .pressSequentially('Ghaziabad', { delay: 80 });
  await page
    .getByRole('option', { name: /Ghaziabad/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'More: Elders (over 60)' }).click();
  await page.getByLabel(/gets breathless on smoggy days/).check();
  await page.getByRole('button', { name: 'Next' }).click();
  await caption(
    page,
    'Rooms, an exhaust fan, daily agarbatti, a mosquito coil at night, a broom. About a minute.',
    4000
  );
  await scrollTo(page, 'text=Habits at home');
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Save and see today' }).click();

  // 0:35 Today: why stuck, windows, top three
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ghaziabad');
  await caption(page, 'Live PM2.5 and weather for my exact location, compared with the WHO guideline.', 4000);
  await scrollTo(page, 'text=Why it is bad today');
  await caption(
    page,
    'It explains why the smog is stuck today, and the one short window worth opening.',
    4500
  );
  await scrollTo(page, 'text=Three things that matter most today');
  await caption(page, 'The three changes that matter most for my family today.', 4000);

  // 0:50 Home floor plan
  await page.getByRole('link', { name: /My home/ }).click();
  await page.locator('button[data-room="kitchen-1"]').waitFor();
  await caption(page, 'Here is my home, room by room: estimated PM2.5 while each room is in use.', 5000);
  await page.locator('button[data-room="kitchen-1"]').click();
  await caption(page, 'Kitchen: running the exhaust while cooking.', 2000);
  await page
    .locator('#room-sheet')
    .getByRole('checkbox', { name: /exhaust fan/ })
    .check();
  await page.waitForTimeout(2500);
  await page.locator('button[data-room="bedroom-1"]').click();
  await caption(
    page,
    'Bedroom: a net instead of the coil makes it far safer for my mother-in-law tonight.',
    2500
  );
  await page
    .locator('#room-sheet')
    .getByRole('checkbox', { name: /net or plug-in repellent/ })
    .check();
  await page.waitForTimeout(2500);
  await scrollTo(page, 'text=Whole home');
  await caption(page, 'A tested model does the maths. Gemini explains it for my household.', 2500);
  await page.getByRole('button', { name: 'Explain my home' }).click();
  await page.getByText(/Written by Gemini|Written from templates/).waitFor({ timeout: 20_000 });
  await scrollTo(page, 'text=Written by Gemini');
  await page.waitForTimeout(4000);

  // 1:20 Swaps challenge
  await page.getByRole('link', { name: /Swaps/ }).click();
  await caption(page, 'Then three sustainable swaps for a week, with the CO2 I avoid.', 3000);
  const picks = page.getByRole('checkbox', { name: /^Pick / });
  for (const i of [0, 2, 4]) await picks.nth(i).check();
  await page.getByRole('button', { name: 'Start 7-day challenge' }).click();
  await page
    .getByRole('checkbox', { name: /, day 1$/ })
    .nth(0)
    .check();
  await page
    .getByRole('checkbox', { name: /, day 1$/ })
    .nth(1)
    .check();
  await caption(page, 'Each ticked day adds to the CO2 avoided so far.', 3500);

  // 1:35 Mohalla
  await page.getByRole('link', { name: /Mohalla/ }).click();
  await caption(
    page,
    'For the neighbourhood, it drafts a polite message for our society group, in Hindi too.',
    3000
  );
  await page.getByRole('radio', { name: 'Hindi' }).check();
  await page.getByRole('button', { name: 'Draft message' }).click();
  await page.getByRole('textbox', { name: 'WhatsApp message' }).waitFor({ timeout: 20_000 });
  await scrollTo(page, '#wa-text');
  await page.waitForTimeout(3000);
  await scrollTo(page, '.board');
  await caption(page, 'A printable notice and a five-point checklist for the society.', 4000);

  // 1:50 Poocho
  await page.getByRole('link', { name: /Poocho/ }).click();
  await caption(page, 'And I can ask Poocho. It runs my home model before it answers.', 2500);
  await page.getByRole('button', { name: 'What if we stop the mosquito coil tonight?' }).click();
  await page.waitForTimeout(9000);

  // 2:02 Keyboard and estimates
  await page.getByRole('link', { name: /My home/ }).click();
  await page.locator('button[data-room="living-1"]').waitFor();
  await caption(
    page,
    'It works by keyboard and screen reader, in English and Hindi, and shows how every number is estimated.',
    1500
  );
  await page.locator('button[data-room="living-1"]').focus();
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(700);
  }
  await page.goto('/how-we-estimate?lang=hi');
  await caption(page, 'Aangan: clean air starts at home. साफ़ हवा की शुरुआत घर से।', 5000);
  await page.goto('/how-we-estimate?lang=en');
});
