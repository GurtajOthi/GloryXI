import { test, expect } from '@playwright/test';
test('loads the development screen without horizontal overflow', async ({
  page,
}) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('PerfectXI');
  await expect(page.getByRole('heading', { name: 'PerfectXI' })).toBeVisible();
  await expect(page.getByText('Build Your XI. Conquer Europe.')).toBeVisible();
  await expect(page.getByText('In development')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
