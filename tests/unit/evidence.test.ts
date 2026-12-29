import { expect, it } from 'vitest';
import {
  suggestions,
  summarize,
  type Appearance,
} from '../../scripts/players/evidence.mts';
const starts: Appearance[] = [10, 14, 21].map((d) => ({
  day: '2026-12-' + d,
  fixture: String(d),
  player: 'a',
  club: 'b',
  role: 'RB',
  minutes: 80,
  confirmed: true,
  start: true,
  source: 'https://example.org',
}));
const suggest = (a: Appearance[]) => suggestions(a, 'a', 'b', '2026-12-27');
it('only suggests recurring, confirmed, recent roles for this club', () => {
  expect(suggest(starts)).toEqual([{ role: 'RB', starts: 3 }]);
  for (const change of [
    { confirmed: false },
    { start: false },
    { minutes: null },
    { minutes: 10 },
    { day: '2026-12-31' },
    { day: '2025-12-01' },
    { club: 'other' },
    { player: 'other' },
    { role: 'CB' as const },
  ])
    expect(suggest([...starts.slice(1), { ...starts[0]!, ...change }])).toEqual(
      [],
    );
  expect(() => suggest([...starts, ...starts])).toThrow();
});
it('weights by actual minutes and keeps unknown values distinct from zero', () => {
  const a = { fixture: '1', player: 'a', season: '26', minutes: 30, value: 1 };
  const b = { ...a, fixture: '2', minutes: 90, value: 0 };
  expect(summarize([a, b])).toEqual({ minutes: 120, total: 1, per90: 0.75 });
  expect(summarize([b]).per90).toBe(0);
  expect(summarize([a, { ...b, value: null }]).total).toBeNull();
  expect(summarize([{ ...a, minutes: null }]).per90).toBeNull();
  expect(() => summarize([a, a])).toThrow();
  expect(() => summarize([a, { ...b, season: '25' }])).toThrow();
  expect(() => summarize([{ ...b, minutes: -1 }])).toThrow();
});
