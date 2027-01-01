import { expect, it } from 'vitest';
import { zeroSupported, calculate } from '../../scripts/season/rules.mts';
import { completed } from '../../scripts/pitch/fixtures.mts';
const zero = { goals: 0, minutes_played: 82, accurate_passes: 2 };
it('requires whole match reconciliation and player evidence for an inferred zero', () => {
  expect(zeroSupported(true, 0, zero)).toBe(true);
  expect(zeroSupported(false, 0, zero)).toBe(false);
  expect(zeroSupported(true, 1, zero)).toBe(false);
  expect(zeroSupported(true, 0, { ...zero, expected_goals: 0.1 })).toBe(false);
  expect(zeroSupported(true, 0, { goals: 0 })).toBe(false);
});
it('combines distinct domestic spells without averaging percentages or duplicating fixtures', () => {
  const games = Array.from({ length: 5 }, (_, i) => ({
    match: String(i),
    season: '2026/2027',
    league: String(i),
    club: String(i),
    date: '2026-12-01',
    fixture: 'A v B',
    starter: true,
    stats: { ...zero, accurate_passes_total: 4 + i },
  }));
  const a = calculate(games);
  expect(a.appearances).toBe(5);
  expect(a.metrics.passing?.value).toBeCloseTo(100 / 3);
  expect(() => calculate([...games, ...games])).toThrow();
  expect(() =>
    calculate([{ ...games[0]!, stats: { ...zero, accurate_passes_total: 1 } }]),
  ).toThrow();
});
it.each(['abandoned', 'suspended', 'postponed', 'cancelled', 'not_started'])(
  'excludes %s fixtures even with scores',
  (status) => {
    expect(
      completed(
        {
          status,
          time_utc: '2026-11-01T11:00:00Z',
          score_home: 1,
          score_away: 1,
        },
        '2026/2027',
      ),
    ).toBe(false);
  },
);
