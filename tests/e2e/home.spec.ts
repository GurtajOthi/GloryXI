import { test, expect } from '@playwright/test';
test('loads the game setup without horizontal overflow', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('GloryXI');
  await expect(
    page.getByRole('heading', { name: 'Road to Glory' }),
  ).toBeVisible();
  await expect(page.getByText('Build Your XI. Conquer Europe.')).toBeVisible();
  await expect(page.getByText('Draw coming soon')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
