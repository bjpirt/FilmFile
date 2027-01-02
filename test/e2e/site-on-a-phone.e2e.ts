import type { Page } from '@playwright/test';
import { fixtureSets } from '../../apps/backend/test/support/lab-scans.ts';
import { expect, test } from './support/isolated-test.ts';
import { createRoll } from './support/journeys.ts';

/** One finger across the middle of the screen. */
async function swipe(page: Page, by: number): Promise<void> {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const touch = await page.context().newCDPSession(page);
  const x = width / 2 - by / 2;
  const y = height / 2;
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y }],
  });
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x + by, y }],
  });
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
}

/** Whether the photo fills the window one way, whole, and the page can't scroll. */
async function fillsTheScreen(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const photo = document.querySelector('.frame-photo > img');
    const box = photo?.getBoundingClientRect();
    return (
      box?.width === window.innerWidth &&
      box.height === window.innerHeight &&
      photo !== null &&
      getComputedStyle(photo).objectFit === 'contain' &&
      document.documentElement.scrollHeight <= window.innerHeight
    );
  });
}

test('look at a site on a phone and a tablet: a photo fills the screen, with its details shown for a moment, then on a tap, and kept while swiping (D128)', async ({
  page,
  browser,
}) => {
  await createRoll(page, '2026-061', {
    year: '2026',
    month: 'September',
    newEvent: 'Skye walk',
    newCamera: { make: 'Leica', model: 'M6' },
    scans: fixtureSets.headToTail,
  });
  await page.getByRole('link', { name: 'Sites' }).click();
  await page.getByRole('button', { name: 'New site' }).click();
  await page.getByLabel('Name').fill('Skye');
  await page.getByRole('button', { name: 'Add site' }).click();
  await page.getByLabel('Copyright notice').fill('© The journeys');
  await page.getByLabel('Copyright notice').blur();
  await page.getByRole('button', { name: 'Build site' }).click();
  await expect(page.getByText('Up to date')).toBeVisible();
  const address = new URL('/built-sites/skye/', page.url()).href;

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 820, height: 1180 },
  ]) {
    const context = await browser.newContext({
      viewport,
      hasTouch: true,
      isMobile: true,
    });
    const phone = await context.newPage();
    await phone.goto(address);
    await phone.getByRole('link', { name: /Skye walk/ }).tap();
    await phone.locator('.photo a').nth(1).tap();

    // The photo alone, with the rest over it for a moment.
    const back = phone.getByRole('link', { name: '← Skye walk' });
    const details = phone.locator('.frame-info');
    await expect(back).toHaveCSS('opacity', '1');
    await expect(phone.locator('.frame-bar')).toHaveCSS('opacity', '1');
    expect(await fillsTheScreen(phone)).toBe(true);
    await expect(phone.locator('.filmstrip')).toBeHidden();
    await expect(phone.locator('.site-header')).toBeHidden();
    await expect(phone.locator('.site-foot')).toBeHidden();
    await expect(phone.locator('.frame-bar')).toHaveCSS('opacity', '0');
    await expect(details).toHaveCSS('opacity', '0');

    // The rest is the same whichever way up, and on a tablet.
    if (viewport.width !== 390) {
      await context.close();
      continue;
    }

    // Hidden, and a swipe keeps them so.
    await swipe(phone, -200);
    await expect(phone.getByText('3 / 6')).toBeAttached();
    await expect(details).toHaveCSS('opacity', '0');

    // A tap shows them, and a swipe keeps them so.
    await phone.touchscreen.tap(viewport.width / 2, viewport.height / 2);
    await expect(details).toHaveCSS('opacity', '1');
    await expect(details.getByText('Leica M6')).toBeVisible();
    await expect(details.getByText('© The journeys')).toBeVisible();
    await swipe(phone, 200);
    await expect(phone.getByText('2 / 6')).toBeVisible();
    await expect(details).toHaveCSS('opacity', '1');

    // Another tap hides them, and they can still be reached by keyboard.
    await phone.touchscreen.tap(viewport.width / 2, viewport.height / 2);
    await expect(details).toHaveCSS('opacity', '0');
    await back.focus();
    await expect(details).toHaveCSS('opacity', '1');
    await phone.getByRole('link', { name: 'Next frame' }).tap();
    await expect(phone.getByText('3 / 6')).toBeVisible();

    // Past the first photo, a swipe does nothing.
    await back.tap();
    await phone.locator('.photo a').first().tap();
    await swipe(phone, 200);
    await expect(phone.getByText('1 / 6')).toBeAttached();
    await context.close();
  }

  // Without the script everything is always shown.
  const plain = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    javaScriptEnabled: false,
  });
  const still = await plain.newPage();
  await still.goto(address);
  await still.getByRole('link', { name: /Skye walk/ }).tap();
  await still.locator('.photo a').first().tap();
  await expect(still.getByRole('link', { name: 'Next frame' })).toBeVisible();
  await expect(still.getByText('Leica M6')).toBeVisible();
  await plain.close();
});
