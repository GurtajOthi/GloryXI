import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Pitch } from '../../src/features/setup/Pitch';
import {
  formations,
  restore,
  defaults,
  storageKey,
} from '../../src/features/setup/options';
afterEach(() => {
  cleanup();
  localStorage.clear();
});
it.each(formations)('previews eleven positions for %s', (formation) => {
  const { container } = render(<Pitch formation={formation} />);
  expect(container.querySelectorAll('.position')).toHaveLength(11);
  expect(container.querySelectorAll('.position b')[10]?.textContent).toBe('GK');
});
it('recovers from corrupt or empty saved pools', () => {
  localStorage.setItem(storageKey, '{');
  expect(restore()).toEqual(defaults);
  localStorage.setItem(
    storageKey,
    JSON.stringify({ ...defaults, leagues: [], eras: ['invalid'] }),
  );
  expect(restore()).toEqual(defaults);
});
