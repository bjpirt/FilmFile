import type { Page } from '@playwright/test';
import { fixtureSets } from '../../apps/backend/test/support/lab-scans.ts';
import { expect, test } from './support/isolated-test.ts';
import { createRoll, goTo, rollsShown, sidebar } from './support/journeys.ts';

// Rolls from years, and with a camera, lens and film stock, no other journey
// uses, so its counts are its own.

async function expectNoSidewaysScroll(page: Page) {
  // As a string: the tests are typed without the browser's globals.
  expect(
    await page.evaluate(
      'document.documentElement.scrollWidth - window.innerWidth',
    ),
  ).toBeLessThanOrEqual(0);
}

test('find rolls: group by year, filter by year, camera, lens or film stock, switch views, and keep it all through reloads', async ({
  page,
}) => {
  await createRoll(page, '2023-301', {
    newCamera: { make: 'Leica', model: 'M6' },
    newLens: { make: 'Mamiya', name: 'Sekor C', focalLength: '80' },
    newFilmStock: { make: 'Agfa', name: 'Vista', iso: '200' },
  });
  await createRoll(page, '2024-302', { camera: 'Leica M6' });
  await createRoll(page, '2024-303', { filmStock: 'Agfa Vista 200' });
  await page.goto('/');

  await page.getByRole('button', { name: 'View options' }).click();
  await page.getByLabel('Group by').selectOption('year');
  await expect(
    page.getByRole('heading', { level: 2, name: '2024 2 rolls' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 2, name: '2023 1 roll' }),
  ).toBeVisible();

  await goTo(page, 'Rolls', '2024');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Rolls from 2024' }),
  ).toBeVisible();
  await expect(rollsShown(page)).toHaveText(['2024-302', '2024-303']);

  await page.getByRole('button', { name: 'List' }).click();
  await expect(page.getByRole('table')).toBeVisible();

  // The address keeps the view, grouping and filter.
  await page.reload();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(rollsShown(page)).toHaveText(['2024-302', '2024-303']);

  // Back goes to the grid, still filtered.
  await page.goBack();
  await expect(page.getByRole('table')).toBeHidden();
  await expect(rollsShown(page)).toHaveText(['2024-302', '2024-303']);

  // Rolls shot on a camera, from any year, still grouped by year.
  await goTo(page, 'Cameras', 'Leica M6');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Rolls shot on Leica M6' }),
  ).toBeVisible();
  await expect(rollsShown(page)).toHaveText(['2024-302', '2023-301']);

  // Rolls shot with a lens.
  await goTo(page, 'Lenses', 'Mamiya Sekor C 80mm');
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Rolls shot with Mamiya Sekor C 80mm',
    }),
  ).toBeVisible();
  await expect(rollsShown(page)).toHaveText(['2023-301']);

  // Rolls of a film stock.
  await goTo(page, 'Film stocks', 'Agfa Vista 200');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Rolls of Agfa Vista 200' }),
  ).toBeVisible();
  await expect(rollsShown(page)).toHaveText(['2024-303', '2023-301']);

  // The sidebar can be hidden, and stays hidden after a reload.
  await page.getByRole('button', { name: 'Hide the sidebar' }).click();
  await expect(sidebar(page)).toBeHidden();
  await page.reload();
  await expect(sidebar(page)).toBeHidden();
  await page.getByRole('button', { name: 'Show the sidebar' }).click();
  await expect(sidebar(page)).toBeVisible();

  // Going into a roll and back by its breadcrumb keeps the film stock chosen.
  await rollsShown(page).filter({ hasText: '2024-303' }).click();
  await expect(
    page.getByRole('heading', { name: 'Roll 2024-303' }),
  ).toBeVisible();
  await page.locator('.breadcrumb', { hasText: 'Rolls' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Rolls of Agfa Vista 200' }),
  ).toBeVisible();
  await expect(rollsShown(page)).toHaveText(['2024-303', '2023-301']);

  // In a narrow window the sidebar opens over the page, until a year is chosen.
  await page.setViewportSize({ width: 400, height: 800 });
  await expect(sidebar(page)).toBeHidden();
  await page.getByRole('button', { name: 'Show the sidebar' }).click();
  await goTo(page, 'Rolls', '2023');
  await expect(sidebar(page)).toBeHidden();
  await expect(rollsShown(page)).toHaveText(['2023-301']);
  await expectNoSidewaysScroll(page);
});

test('the sidebar beside a frame in a window 700px wide, and the pages in one of 400px, with nothing cut off', async ({
  page,
}) => {
  await createRoll(page, '2023-311', { scans: fixtureSets.headToTail });
  const roll = page.url();
  await page.getByRole('link', { name: 'Open frame 1' }).click();
  await page.getByRole('button', { name: 'Show details' }).click();

  for (const width of [700, 400]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(sidebar(page)).toBeVisible({ visible: width === 700 });
    await expect(
      page.getByRole('heading', { level: 1, name: 'Frame 1' }),
    ).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScroll(page);
  }
  await page.goto(roll);
  await expect(page.getByText('6 frames')).toBeVisible();
  await expectNoSidewaysScroll(page);
});
