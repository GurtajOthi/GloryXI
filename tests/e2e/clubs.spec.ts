import { expect, test } from '@playwright/test';
test('explores all current leagues and a specific shirt', async ({ page }) => {
  await page.goto('/dev/clubs');
  const tiles = page.locator('.clubTile');
  await expect(tiles).toHaveCount(96);
  const filters = page.locator('.filters button');
  for (const [i, n] of [96, 20, 20, 20, 18, 18].entries()) {
    await filters.nth(i).click();
    await expect(tiles).toHaveCount(n);
    await expect(page.locator('[title="Newly promoted"]')).toHaveCount(
      i === 0 ? 14 : i === 5 ? 2 : 3,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await filters.first().click();
  const search = page.getByRole('searchbox');
  await search.fill('Malaga');
  await expect(tiles).toHaveCount(1);
  await expect(tiles).toContainText('Málaga');
  await search.fill('man utd');
  await expect(tiles).toHaveCount(1);
  await tiles.click();
  await expect(page.locator('.showcase strong')).toHaveText(
    'Manchester United',
  );
  await page.getByRole('button', { name: 'Show back' }).click();
  await expect(page.locator('.showArt')).toContainText('11');
  await search.fill('no such club');
  await page.getByText('Clear filters').click();
  await page.getByRole('button', { name: 'Monograms' }).click();
  await expect(tiles.first()).toContainText('AC Milan');
  await page
    .getByRole('button', { name: 'Reverse alphabetical order' })
    .click();
  await expect(tiles.first()).not.toContainText('AC Milan');
  await page.getByRole('button', { name: 'Compact' }).click();
  await search.fill('PSG');
  await expect(tiles).toHaveCount(1);
  await expect(tiles).toContainText('Paris Saint-Germain');
});
