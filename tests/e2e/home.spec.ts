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
test('setup changes the lineup, persists choices and supports Escape', async ({
  page,
}) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Set up draft' });
  await button.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Modern')).toBeVisible();
  await expect(dialog.getByText(/Historical eras|2000s/)).toHaveCount(0);
  await dialog.getByRole('button', { name: '3-5-2' }).click();
  await expect(dialog.getByRole('img', { name: /3-5-2/ })).toBeVisible();
  for (const name of [/La Liga/, /Serie A/])
    await dialog.getByRole('button', { name }).click();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(page.locator('.pool')).toContainText('56 clubs');
  await page.getByRole('button', { name: 'Settings' }).click();
  for (const name of ['Sound', 'Reduce motion', 'Show player ratings'])
    await dialog.getByRole('switch', { name }).click();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await page.reload();
  await expect(page.getByRole('combobox')).toHaveValue('3-5-2');
  await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.position').first()).toHaveCSS(
    'transition-duration',
    '0s',
  );
  await button.click();
  for (const name of [/La Liga/, /Serie A/])
    await expect(dialog.getByRole('button', { name })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  await expect(
    dialog.getByRole('switch', { name: 'Show player ratings' }),
  ).not.toBeChecked();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});
test('opens help, upcoming modes and compact navigation', async ({ page }) => {
  await page.goto('/');
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Help' }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(7);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'More modes' }).click();
  await expect(dialog.getByText('Private Tournaments')).toBeVisible();
  await page.keyboard.press('Escape');
  if (page.viewportSize()!.width < 921) {
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(dialog.getByText('Leaderboards')).toBeVisible();
    await dialog.getByRole('link', { name: 'Play' }).click();
    await expect(dialog).toBeHidden();
  }
});
test('keeps all formations separate at the requested breakpoints', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.position').first()).toHaveCSS(
    'transition-duration',
    '0s',
  );
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [393, 852],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ] as const) {
    if (width < 921 !== (info.project.name === 'mobile')) continue;
    await page.setViewportSize({ width, height });
    await expect(
      page.getByRole('button', { name: 'Set up draft' }),
    ).toBeInViewport({ ratio: 1 });
    for (const formation of ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '3-4-3']) {
      await page.getByRole('combobox').selectOption(formation);
      await expect(
        page.getByRole('img', { name: new RegExp(formation) }),
      ).toBeVisible();
      const fits = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.position')].map((el) =>
          el.getBoundingClientRect(),
        );
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          boxes.length === 11 &&
          boxes.every((a, i) =>
            boxes
              .slice(i + 1)
              .every(
                (b) =>
                  a.right <= b.left ||
                  b.right <= a.left ||
                  a.bottom <= b.top ||
                  b.bottom <= a.top,
              ),
          )
        );
      });
      expect(fits, width + ' ' + formation).toBe(true);
    }
    await page.getByRole('button', { name: 'Set up draft' }).click();
    expect(
      await page
        .locator('.body')
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBeTruthy();
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.scrollTo(0, 0));
  }
});
