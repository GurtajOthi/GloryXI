// @vitest-environment node
import { it, expect } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { stage, type Data } from '../../scripts/performance/store.mts';
import {
  values,
  enrich,
  participation,
} from '../../scripts/performance/normalize.mts';
import {
  summarize,
  weightedMean,
  divide,
  type Game,
} from '../../src/features/players/performance';
const game = (s: Game['stats'], starter = true): Game => ({
  match: 'a',
  club: 'old',
  fixture: 'A vs B',
  season: '2026/2027',
  league: 'eng-1',
  starter,
  date: '2026-10-01',
  stats: s,
});
it('restricts exposure and weights opportunities', () => {
  const a = game({
      minutes_played: 90,
      accurate_passes: 80,
      accurate_passes_total: 100,
      goals: 1,
    }),
    b = game(
      { minutes_played: 10, accurate_passes: 0, accurate_passes_total: 10 },
      false,
    );
  expect(summarize([a, b], 'passing').value).toBeCloseTo(8000 / 110);
  expect(summarize([a, b], 'goals')).toMatchObject({
    complete: false,
    count: 1,
    per90: 1,
    minutes: 90,
    perStart: 1,
  });
  expect(
    summarize([game({ goals: 0, minutes_played: 0 })], 'goals'),
  ).toMatchObject({ value: 0, per90: null });
  expect(summarize([game({})], 'goals').value).toBeNull();
  expect(divide(1, 0)).toBeNull();
  expect(
    weightedMean([
      { minutes: 90, value: 10 },
      { minutes: 10, value: 0 },
    ]),
  ).toBe(9);
});
it('rejects changed shapes and invalid minutes', () => {
  expect(() =>
    values([{ stats: { x: { key: 'minutes_played', stat: { value: -1 } } } }]),
  ).toThrow();
  expect(() => values({})).toThrow();
});
it('requires attributable shots and full keeper exposure for a clean sheet', () => {
  const s: Game['stats'] = { saves: 1, goals_conceded: 0 };
  const shot = {
    player: { id: 'striker' },
    keeper: { id: 'k' },
    team_id: 'b',
    event_type: 'AttemptSaved',
    is_on_target: true,
    expected_goals_on_target: 0.5,
  };
  enrich(
    s,
    'k',
    'a',
    [
      shot,
      { ...shot, event_type: 'OwnGoal' },
      { ...shot, keeper: { id: 'other' } },
    ],
    true,
    false,
  );
  expect(s).toMatchObject({ faced: 1, prevented: 0.5 });
  expect(s.cleanSheet).toBeUndefined();
});
it('keeps prior club rows, rolls back conflicts and prevents rewriting snapshots', async () => {
  const db = new PGlite();
  const row = { ...game({}), id: 'local-test', pid: 'p_one' };
  const data = {
    pin: 'fixture',
    version: '1',
    rows: [row, { ...row, club: 'new', match: 'b' }],
    sums: [row],
  } as unknown as Data;
  try {
    await stage(db, data, true);
    const count = async () =>
      (await db.query('select count(*)::int n from performance_match')).rows[0];
    expect(await count()).toEqual({ n: 0 });
    expect(await stage(db, data)).toEqual(await stage(db, data));
    await expect(
      stage(db, { ...data, rows: data.rows.concat(data.rows) }),
    ).rejects.toThrow();
    await expect(
      db.exec("update performance_match set club='wrong'"),
    ).rejects.toThrow();
    expect(await count()).toEqual({ n: 2 });
  } finally {
    await db.close();
  }
}, 15000);
it('separates unused, dismissed, late-entry and resumed-match clocks', () => {
  expect(participation(false)).toBe('unused');
  expect(
    participation(true, undefined, { minute: 36, event_type: 'redcard' }),
  ).toBe('played');
  expect(participation(false, { minute: 90, minute_added: 4 })).toBe('played');
  expect(participation(true, { minute: 82 }, { minute: 25 })).toBe('review');
  expect(() => participation(false, { minute: -2 })).toThrow();
  expect(
    summarize(
      [game({ goals: 1 }), game({ minutes_played: 30, goals: 0 })],
      'goals',
    ).per90,
  ).toBeNull();
});
it('retains a relegated club with no linked players and rejects double counting', async () => {
  const db = new PGlite();
  try {
    const held = {
      ...game({}),
      id: null,
      pid: 'p_prior',
      match: 'm_prior',
      club: 'c107',
      season: '2025/2026',
    };
    const data = {
      pin: 'test',
      version: 'prior',
      rows: [],
      sums: [],
      held: [held],
    };
    await stage(db, data, true);
    expect(
      (await db.query('select * from historical_observation')).rows,
    ).toHaveLength(0);
    expect(await stage(db, data)).toEqual(await stage(db, data));
    await expect(stage(db, { ...data, held: [held, held] })).rejects.toThrow();
    await expect(
      db.exec("update historical_observation set club='bad'"),
    ).rejects.toThrow();
    expect(
      (await db.query('select * from historical_observation')).rows,
    ).toHaveLength(1);
    const row = { ...held, id: 'verified' };
    await expect(
      stage(db, { ...data, rows: [row], sums: [row] }),
    ).rejects.toThrow('Unlinked evidence mismatch');
    expect(
      (await db.query('select * from performance_match')).rows,
    ).toHaveLength(0);
  } finally {
    await db.close();
  }
}, 15000);
