import { it, expect } from 'vitest';
import { layout } from '../../src/engine/formations';
import { apply, empty, validate } from '../../src/engine/squad';
import {
  evaluateRoster,
  defaults,
  candidates,
  pack,
  restoreXI,
} from '../../src/features/builder/roster';
import type { PlayerRow } from '../../src/features/players/model';

const row = {
  id: 'one',
  member: true,
  ready: true,
  season: '2026-27',
  clubId: 'c001',
  leagueId: 'eng-1',
  name: 'Áda van Zee',
  short: 'Zee',
  primary: 'LW',
  secondary: ['RW'],
  aliases: ['Mímo'],
  number: null,
  nations: ['ENG'],
} as PlayerRow;
const players = evaluateRoster(
  [row, { ...row, id: 'two', clubId: 'c002' }],
  'rev',
  { two: { apps: 1, minutes: 45 } },
);
const pool = {
  players,
  revision: 'rev',
  current: 'c',
  prior: 'p',
  normalized: 'n',
};
const slot = (id: string) => layout('4-3-3').slots.find((s) => s.id === id)!;
it('restricts private evaluation to current reviewed members without demanding stats', () => {
  expect(
    evaluateRoster(
      [
        { ...row, member: false },
        { ...row, season: '2025-26' },
        { ...row, primary: null },
        { ...row, ready: false },
        { ...row, clubId: 'c109' },
      ],
      'rev',
      {},
    ),
  ).toHaveLength(0);
  expect(() => evaluateRoster([row, row], 'rev', {})).toThrow();
  expect(players[0]).toMatchObject({
    shirt: 'van Zee',
    number: null,
    minutes: null,
  });
});
it('filters aliases, league, club, position, strict fit and missing totals', () => {
  const f = {
    ...defaults,
    query: 'mimo',
    primary: 'LW',
    secondary: 'RW',
    fit: 'secondary',
    nation: 'ENG',
    league: 'eng-1',
  };
  expect(candidates(players, slot('RW'), f, 'c001')).toEqual([players[0]]);
  expect(candidates(players, slot('LW'), f)).toEqual([]);
  expect(candidates(players, slot('GK'), defaults)).toEqual([]);
  expect(
    candidates(players, slot('LW'), {
      ...defaults,
      query: 'ada',
      sort: 'Minutes',
    })[0]?.id,
  ).toBe('two');
  expect(
    candidates(players, slot('LW'), { ...defaults, club: 'c001' }, 'c002'),
  ).toEqual([]);
});
it('reconstructs trusted version assignments and rejects invalid saves', () => {
  const p = players[0]!;
  const s = apply(empty(), { type: 'ASSIGN_PLAYER', slot: 'LW', player: p });
  const raw = pack(s, 'rev');
  expect(raw).not.toContain('Zee');
  expect(restoreXI(raw, pool)?.assignments[0]?.player).toBe(p);
  for (const invalid of [
    '{',
    raw.replace('LW', 'GK'),
    raw.replace('rev/one', 'rev/missing'),
    pack(s, 'other'),
    raw.replace('"schema":1', '"schema":2'),
    pack(
      { ...s, assignments: [...s.assignments, { player: p, slot: 'RW' }] },
      'rev',
    ),
  ])
    expect(restoreXI(invalid, pool)).toBeNull();
  expect(
    restoreXI(raw, { ...pool, players: [{ ...p, primary: 'GK' }] }),
  ).toBeNull();
  expect(
    validate({
      ...s,
      assignments: [
        ...s.assignments,
        { player: { ...p, versionId: 'prior/one' }, slot: 'RW' },
      ],
    }).valid,
  ).toBe(false);
});
