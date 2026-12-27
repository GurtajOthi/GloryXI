import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { expect, it, afterEach } from 'vitest';
import Home from '../../src/app/page';
afterEach(() => {
  cleanup();
  localStorage.clear();
});
it('presents the game, objective and current draft boundary', () => {
  render(<Home />);
  expect(screen.getByRole('img', { name: 'GloryXI' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Road to Glory' })).toBeVisible();
  expect(screen.getByText('Build Your XI. Conquer Europe.')).toBeVisible();
  expect(screen.getByText('Draw coming soon')).toBeVisible();
});
it('moves the preview to two strikers and remembers the change', () => {
  const { container, unmount } = render(<Home />);
  fireEvent.change(screen.getByRole('combobox'), {
    target: { value: '4-4-2' },
  });
  expect(container.querySelectorAll('.pitch b')[1]?.textContent).toBe('ST');
  expect(screen.getAllByText('ST')).toHaveLength(2);
  unmount();
  render(<Home />);
  expect(screen.getByRole('combobox')).toHaveValue('4-4-2');
});
