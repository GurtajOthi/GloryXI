import { test, expect } from '@playwright/test';
test.use({ hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.route('**/dev/squad/pool', (r) =>
    r.fulfill({
      json: {
        revision: 'test',
        current: 'current',
        prior: 'old',
        normalized: 'test',
        players: ['Alpha', 'Beta'].map((id) => ({
          id,
          displayName: id,
          fullName: id,
          versionId: 'test/' + id,
          primary: 'LW',
          secondary: ['RW'],
          shirt: id,
          clubId: 'c001',
          club: 'Bournemouth',
          league: 'eng-1',
          terms: id.toLowerCase(),
          nations: [],
          apps: null,
          minutes: null,
        })),
      },
    }),
  );
  await page.route('**/dev/players/stats?*', (r) => r.fulfill({ status: 404 }));
  await page.goto('/dev/squad');
});
test('private selection, movement, recovery and replacement', async ({
  page,
}) => {
  const left = page.locator('[data-slot=LW]'),
    right = page.locator('[data-slot=RW]');
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await left.press('Enter');
  await page.getByRole('searchbox').fill('alph');
  await page.locator('.bInspect').press('Enter');
  await expect(page.getByText(/No linked appearances/)).toBeVisible();
  await button('Select Alpha').tap();
  await page.reload();
  await expect(left).toContainText('Alpha');
  await right.tap();
  await expect(button('Add Alpha')).toBeDisabled();
  await button('Close').tap();
  await left.tap();
  await button('Move').tap();
  await right.tap();
  await expect(right).toContainText('Alpha');
  await right.tap();
  await button('Replace').tap();
  await button('Add Beta').tap();
  await expect(right).toContainText('Beta');
  await right.tap();
  await button('Remove').tap();
  await expect(right).toHaveAttribute('data-card', 'false');
  await button('Undo').tap();
  await expect(right).toContainText('Beta');
  await button('Clear XI').tap();
  await button('Cancel').tap();
  await expect(right).toContainText('Beta');
  await button('Clear XI').tap();
  await button('Clear all').tap();
  await expect(right).toHaveAttribute('data-card', 'false');
});
test('preserves incompatible saves until explicitly backed up', async ({
  page,
}) => {
  await page.evaluate(() => localStorage.setItem('glory.private-xi.v1', 'bad'));
  await page.reload();
  await expect(page.locator('.builder').getByRole('alert')).toContainText(
    'Autosave paused',
  );
  await page.getByText('Back up old save', { exact: false }).last().click();
  await expect(page.locator('.builder').getByRole('alert')).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).some(
        (k) => k.includes('.backup.') && localStorage[k] === 'bad',
      ),
    ),
  ).toBe(true);
});
test('storage unavailable keeps an in-memory squad', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('denied');
      },
    }),
  );
  await page.reload();
  await expect(page.getByText(/Storage unavailable/)).toBeVisible();
  await page.locator('[data-slot=LW]').click();
  await page.getByRole('button', { name: 'Add Beta' }).click();
  await expect(page.locator('[data-slot=LW]')).toContainText('Beta');
});
test('profile outage preserves eligibility', async ({ page }) => {
  await page.route('**/dev/players/stats?*', (r) => r.fulfill({ status: 503 }));
  await page.locator('[data-slot=LW]').click();
  await page.locator('.bInspect').first().click();
  await expect(page.getByText(/Performance unavailable/)).toBeVisible();
  await page.getByRole('button', { name: 'Select Alpha' }).click();
  await expect(page.locator('[data-slot=LW]')).toContainText('Alpha');
});
