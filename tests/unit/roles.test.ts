import { it, expect } from 'vitest';
import { position } from '@/server/data/normalize';
import { roles } from '@/engine/formations';
it.each(Object.entries(roles))(
  'recognizes %s and its label',
  (role, [label]) => {
    expect(position(label)).toBe(role);
    expect(position(role)).toBe(role);
  },
);
it.each([
  'Defender',
  'Midfielder',
  'Attacker',
  'Forward',
  'Full-back',
  'Wing-back',
  'Winger',
])('holds ambiguous %s', (label) => expect(position(label)).toBeNull());
it('normalizes detailed football labels', () => {
  expect(position('Right-back')).toBe('RB');
  expect(position('Second striker')).toBe('CF');
  expect(position('Centre forward')).toBe('CF');
});
