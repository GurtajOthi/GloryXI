import { expect, test } from '@playwright/test';
test('browses and filters a private pilot without rating cues', async ({
  page,
}) => {
  await page.goto('/dev/clubs');
  await page.getByRole('link', { name: 'Player squads' }).click();
  await expect(page.getByRole('heading', { name: 'Squad room' })).toBeVisible();
  if (await page.getByText(/Run pnpm players/).count()) {
    await expect(page.locator('.person')).toHaveCount(0);
    return;
  }
  const cards = page.locator('.person');
  await expect(cards.first()).toBeVisible();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.getByRole('button', { name: 'All clubs' }).click();
  expect(await cards.count()).toBeLessThanOrEqual(36);
  const more = page.locator('.moreSquads');
  if (await more.count()) {
    await more.click();
    expect(await cards.count()).toBeGreaterThan(36);
  }
  await page.getByRole('searchbox').fill('Arsenal');
  await expect(cards.first()).toContainText('ARS');
  await page.getByRole('searchbox').clear();
  await page.getByLabel('Role scope').selectOption('primary');
  await page.getByLabel('League', { exact: true }).selectOption('esp-1');
  await page.getByLabel('Club', { exact: true }).selectOption('BAR');
  await expect(cards.first()).toContainText('BAR');
  await page.locator('.labCounts summary').click();
  await expect(page.locator('.labCounts button')).toHaveCount(15);
  await page.locator('.labCounts summary').click();
  await page.getByLabel('Evidence filter').selectOption('multi');
  await expect(cards.first()).toBeVisible();
  await page.getByLabel('Evidence filter').selectOption('');
  await page.getByLabel('Position', { exact: true }).selectOption('GK');
  await expect(cards.first()).toContainText('GK');
  await page.getByLabel('Nationality', { exact: true }).selectOption('ESP');
  await expect(cards.first()).toContainText('Spain');
  await page.getByLabel('Sort players').selectOption('name');
  const name = await cards.first().locator('strong').innerText();
  await page
    .getByRole('searchbox')
    .fill(name.normalize('NFD').replace(/\p{M}/gu, ''));
  await cards.first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).not.toContainText(/Rating|Overall/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
test('keeps private performance optional and navigable', async ({ page }) => {
  await page.goto('/dev/players');
  const pilot = page.locator('.showStats');
  if (!(await pilot.count())) {
    await expect(page.locator('.statProfile')).toHaveCount(0);
    return;
  }
  await pilot.click();
  await page.locator('.person').first().click();
  const d = page.getByRole('dialog');
  await expect(d.locator('.statProfile')).toBeVisible();
  for (const section of ['Passing', 'Per 90', 'Matches', 'Evidence']) {
    await d.getByRole('button', { name: section, exact: true }).click();
    expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
  }
});
test('filters exposure and compares two privately loaded profiles', async ({
  page,
}) => {
  await page.goto('/dev/players');
  if (!(await page.locator('.showStats').count())) return;
  await page.getByLabel('Playing time').selectOption('long');
  await page.getByLabel('Evidence filter').selectOption('complete');
  const cards = page.locator('.person');
  if ((await cards.count()) < 2) return;
  await cards.first().click();
  await page.getByRole('button', { name: /Pin for comparison/ }).click();
  await cards.nth(1).click();
  await page.getByRole('button', { name: /Compare with/ }).click();
  await expect(page.locator('.duoTop svg')).toHaveCount(2);
  await page.getByRole('button', { name: 'Per 90' }).click();
  await expect(page.getByRole('button', { name: 'Per 90' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(
    await page
      .locator('dialog')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
});
test('isolates prior evidence and appearance windows on narrow screens', async ({
  page,
}) => {
  await page.goto('/dev/players');
  const filter = page.getByLabel('Evidence filter');
  if (!(await filter.locator('option[value=historical]').count())) return;
  await filter.selectOption('historical');
  await page.locator('.person').first().click();
  const d = page.getByRole('dialog');
  for (const name of ['2025/26', 'Seasons', 'Recent form']) {
    await d.getByRole('button', { name, exact: true }).click();
    expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
  }
  await d.getByLabel('Performance period').selectOption('last3');
  expect(await d.locator('.recentLog time').count()).toBeLessThanOrEqual(3);
});
test('opens the private peer panel in both seasons when a revision exists', async ({
  page,
}) => {
  await page.goto('/dev/players');
  if (!(await page.locator('.showStats').count())) return;
  await page.getByLabel('Evidence filter').selectOption('complete');
  const cards = page.locator('.person');
  if (!(await cards.count())) return;
  await cards.first().click();
  await page.locator('.statProfile').waitFor();
  if (!(await page.locator('.peerLab').count())) return;
  await page.locator('.peerLab summary').click();
  await page.getByText('Peers · 2025/26').click();
  await expect(page.getByText('Peers · 2025/26')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(
    await page
      .locator('dialog')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
});
