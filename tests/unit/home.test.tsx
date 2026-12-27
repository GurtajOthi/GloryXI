import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import Home from '../../src/app/page';
it('identifies the game and communicates its development status', () => {
  render(<Home />);
  expect(
    screen.getByRole('heading', { level: 1, name: 'PerfectXI' }),
  ).toBeVisible();
  expect(screen.getByText('Build Your XI. Conquer Europe.')).toBeVisible();
  expect(screen.getByText('In development')).toBeVisible();
});
