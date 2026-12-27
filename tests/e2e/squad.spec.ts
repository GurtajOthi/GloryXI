import { expect, test, type Page } from '@playwright/test';
import { formations } from '../../src/engine/formations';
const slot = (page: Page, id: string) =>
  page.locator('[data-slot="' + id + '"]');
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
test.use({ hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.goto('/?squad=lab');
  await expect(page.getByText('Synthetic XI · Dev only')).toBeVisible();
});
test('selects, assigns, inspects, moves and restores with the keyboard', async ({
  page,
}) => {
  const lw = slot(page, 'LW'),
    rw = slot(page, 'RW');
  await lw.press('Space');
  await expect(lw).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(lw).toHaveAttribute('aria-pressed', 'false');
  await lw.press('Enter');
  await button(page, 'Add player').press('Enter');
  await page.locator('.candidate').first().press('Enter');
  await expect(lw).toContainText('Vega');
  await lw.press('Space');
  await expect(page.getByRole('dialog')).toContainText('Milo Vega');
  await button(page, 'Move or swap').press('Enter');
  await expect(rw).toHaveAttribute('data-fit', 'secondary');
  await rw.press('Enter');
  await expect(rw).toContainText('Vega');
  await expect(page.locator('.count strong')).toHaveText('1 / 11');
  await page.reload();
  await expect(rw).toContainText('Vega');
  await page.getByRole('combobox').selectOption('4-4-2');
  await expect(slot(page, 'LM')).toContainText('Vega');
});
test('touch swaps, refuses invalid swaps and preserves impossible changes', async ({
  page,
}) => {
  await button(page, 'Full XI').tap();
  const left = slot(page, 'LW'),
    right = slot(page, 'RW');
  await left.tap();
  await button(page, 'Move or swap').tap();
  await right.tap();
  await expect(right).toContainText('Vega');
  await right.tap();
  await button(page, 'Move or swap').tap();
  await slot(page, 'GK').tap();
  await expect(page.locator('.feedback')).toContainText('cannot play');
  await expect(right).toContainText('Vega');
  await expect(slot(page, 'GK')).toContainText('Cruz');
  await page.getByRole('combobox').selectOption('5-3-2');
  await expect(page.getByRole('combobox')).toHaveValue('4-3-3');
  await expect(page.locator('.feedback')).toContainText('Cannot fit');
  await expect(page.locator('.count')).toContainText('XI complete');
  page.once('dialog', (d) => d.dismiss());
  await button(page, 'Empty').tap();
  await expect(page.locator('.compact')).toHaveCount(11);
});
test('drags a player and suppresses rating cues across card views', async ({
  page,
}) => {
  await button(page, 'Partial').click();
  await slot(page, 'LW').dragTo(slot(page, 'RW'));
  await expect(slot(page, 'RW')).toContainText('Vega');
  await slot(page, 'LCM').dragTo(slot(page, 'RCM'));
  await expect(slot(page, 'RCM')).toContainText('Hart');
  await button(page, 'Settings').click();
  await page.getByRole('switch', { name: 'Show player ratings' }).click();
  await button(page, 'Done').click();
  await expect(page.locator('.kit strong')).toHaveCount(0);
  expect(
    await page
      .locator('.player')
      .evaluateAll(
        (nodes) =>
          new Set(
            nodes.map((n) => getComputedStyle(n).getPropertyValue('--trim')),
          ).size,
      ),
  ).toBe(1);
  await slot(page, 'ST').click();
  await expect(page.locator('.quality,.kit strong')).toHaveCount(0);
  await button(page, 'Close').click();
  await slot(page, 'RCB').click();
  await button(page, 'Add player').click();
  await expect(page.locator('.selection .kit strong')).toHaveCount(0);
});
test('fills all 11 formations and verifies all empty and occupied targets', async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => document.fonts.ready);
  page.on('dialog', (d) => d.accept());
  const widths = [
    [320, 568],
    [375, 667],
    [390, 844],
    [393, 852],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ] as const;
  for (const formation of formations) {
    await button(page, 'Empty').click();
    await page.getByRole('combobox').selectOption(formation);
    for (const filled of [false, true]) {
      if (filled) await button(page, 'Full XI').click();
      await expect(page.locator('.compact')).toHaveCount(filled ? 11 : 0);
      for (const [width, height] of widths) {
        if (width < 921 !== (info.project.name === 'mobile')) continue;
        await page.setViewportSize({ width, height });
        const issues = await page.evaluate(() => {
          const problems: string[] = [];
          const buttons = [
            ...document.querySelectorAll<HTMLElement>('[data-slot]'),
          ];
          const pitch = document
            .querySelector('.squad .pitch')!
            .getBoundingClientRect();
          if (
            buttons.length !== 11 ||
            document.documentElement.scrollWidth > innerWidth
          )
            problems.push('overflow or slot count');
          buttons.forEach((b, i) => {
            const a = b.getBoundingClientRect();
            const badge = b.querySelector('.badge')?.getBoundingClientRect();
            if (
              a.width < 43.8 ||
              a.height < 43.8 ||
              a.top < pitch.top ||
              a.bottom > pitch.bottom ||
              a.left < pitch.left ||
              a.right > pitch.right
            )
              problems.push(b.dataset.slot + ' target');
            if (
              b.dataset.card === 'true' &&
              (!badge || badge.width < 43 || badge.height < 43)
            )
              problems.push(b.dataset.slot + ' invisible');
            for (const other of buttons.slice(i + 1)) {
              const c = other.getBoundingClientRect();
              if (
                a.left < c.right &&
                a.right > c.left &&
                a.top < c.bottom &&
                a.bottom > c.top
              )
                problems.push(
                  b.dataset.slot + ' overlaps ' + other.dataset.slot,
                );
            }
          });
          return problems;
        });
        expect.soft(issues, [formation, width, filled].join(' ')).toEqual([]);
      }
    }
  }
});
test('builds a full XI one selection at a time and verifies confirmation and recovery', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const ids = await page
    .locator('[data-slot]')
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-slot')!));
  for (const [i, id] of ids.entries()) {
    await slot(page, id).click();
    await button(page, 'Add player').click();
    await page.locator('.candidate:enabled').first().click();
    await expect(page.locator('.count strong')).toHaveText(i + 1 + ' / 11');
  }
  await page.reload();
  await expect(page.locator('.compact')).toHaveCount(11);
  page.once('dialog', (d) => d.accept());
  await button(page, 'Empty').click();
  await page.reload();
  await expect(page.locator('.count strong')).toHaveText('0 / 11');
});
test('handles corrupt saves and isolates preview data from the homepage', async ({
  page,
}) => {
  await button(page, 'Full XI').click();
  await page.goto('/');
  await expect(page.locator('.compact,.lab')).toHaveCount(0);
  await slot(page, 'ST').click();
  await expect(page.locator('.context')).toContainText('Striker');
  await expect(button(page, 'Add player')).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('glory.lab.v1', '{'));
  await page.goto('/?squad=lab');
  await expect(page.locator('.feedback')).toContainText('incompatible');
  await expect(page.locator('.compact')).toHaveCount(0);
});
