import type { Page } from '@playwright/test';

/** Show a caption bar near the bottom of the page (the voiceover line for this scene). */
export async function caption(page: Page, text: string, holdMs = 4000): Promise<void> {
  await page.evaluate((line) => {
    let bar = document.getElementById('demo-caption');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'demo-caption';
      Object.assign(bar.style, {
        position: 'fixed',
        left: '50%',
        bottom: '28px',
        transform: 'translateX(-50%)',
        width: 'max-content',
        maxWidth: '980px',
        padding: '12px 22px',
        background: 'rgba(24, 33, 31, 0.94)',
        color: '#ffffff',
        font: '600 21px/1.4 "Public Sans", system-ui, sans-serif',
        borderRadius: '4px',
        zIndex: '1000',
        textAlign: 'center'
      });
      document.body.appendChild(bar);
    }
    bar.textContent = line;
  }, text);
  await page.waitForTimeout(holdMs);
}

/** Remove the caption bar (for scenes that speak for themselves). */
export async function clearCaption(page: Page): Promise<void> {
  await page.evaluate(() => document.getElementById('demo-caption')?.remove());
}

/** Full-screen title or end card in the app's own colours. */
export async function card(page: Page, lines: { title: string; sub: string; foot: string }, holdMs: number) {
  await page.evaluate((c) => {
    const el = document.createElement('div');
    el.id = 'demo-card';
    Object.assign(el.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2000',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: '0 120px',
      background: '#f5f6f4',
      color: '#18211f',
      font: '400 24px/1.5 "Public Sans", system-ui, sans-serif'
    });
    const title = document.createElement('div');
    title.textContent = c.title;
    Object.assign(title.style, {
      font: '700 72px/1.1 "Public Sans", system-ui, sans-serif',
      letterSpacing: '-0.02em'
    });
    const rule = document.createElement('div');
    Object.assign(rule.style, { width: '96px', height: '3px', background: '#9c3d22', margin: '28px 0' });
    const sub = document.createElement('div');
    sub.textContent = c.sub;
    Object.assign(sub.style, { fontSize: '30px', fontWeight: '600' });
    const foot = document.createElement('div');
    foot.textContent = c.foot;
    Object.assign(foot.style, { marginTop: '16px', color: '#4b5652' });
    el.append(title, rule, sub, foot);
    document.body.appendChild(el);
  }, lines);
  await page.waitForTimeout(holdMs);
  await page.evaluate(() => document.getElementById('demo-card')?.remove());
}

/** Smoothly scroll an element to the middle of the screen. */
export async function glide(
  page: Page,
  selector: string,
  settleMs = 1100,
  block: 'center' | 'start' = 'center'
): Promise<void> {
  const target = page.locator(selector).first();
  await target.waitFor();
  await target.evaluate((el, where) => el.scrollIntoView({ behavior: 'smooth', block: where }), block);
  await page.waitForTimeout(settleMs);
}

/** Smoothly scroll back to the top. */
export async function top(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(800);
}
