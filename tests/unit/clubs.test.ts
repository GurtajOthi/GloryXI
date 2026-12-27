import { expect, it } from 'vitest';
import {
  catalogue,
  eligible,
  findClub,
  relegated,
  participates,
  validate,
} from '@/data/clubs/catalogue';
import { competitions, season } from '@/data/clubs/leagues';
import { participants } from '@/server/data/openfootball';
it('covers only current domestic participants', () => {
  validate();
  expect(eligible()).toHaveLength(96);
  expect(competitions.map((l) => eligible([l.id]).length)).toEqual([
    20, 20, 20, 18, 18,
  ]);
  expect(eligible([])).toHaveLength(0);
  expect(eligible(['fra-1', 'deu-1'])).toHaveLength(36);
  expect(eligible().filter((c) => c.promoted)).toHaveLength(14);
  expect(relegated).toHaveLength(14);
  for (const c of relegated) {
    expect(participates(c)).toBe(false);
    expect(findClub(c.id)).toBeUndefined();
  }
  for (const c of catalogue) {
    expect(findClub(c.id)).toBe(c);
    expect(findClub(c.code)).toBe(c);
    expect(participates({ ...c, active: false })).toBe(false);
  }
  expect(findClub('ASM')?.country).toBe('Monaco');
});
it.each([
  ['Barca', 'BAR'],
  ['man utd', 'MUN'],
  ['Malaga', 'MAL'],
  ['Köln', 'KOE'],
  ['La Real', 'RSO'],
  ['Paris Saint Germain', 'PSG'],
  ['Internazionale', 'INT'],
  ['Angers Sporting Club de l’Ouest', 'ANG'],
])('resolves %s', (input, code) => expect(findClub(input)?.code).toBe(code));
it.each([
  { primary: 'red' },
  { pattern: 'unknown' },
  { name: '' },
  { code: 'MUN' },
  { season: '2022' },
  { reference: '' },
  { countryCode: 'XX' },
  { aliases: ['Arsenal'] },
  { id: 'c002' },
])('rejects malformed club %s', (patch) =>
  expect(() =>
    validate([{ ...catalogue[0]!, ...patch }, ...catalogue.slice(1)]),
  ).toThrow(),
);
it('fails closed on incomplete fixtures and wrong season', () => {
  const l = competitions[0]!,
    teams = eligible([l.id]);
  const matches = teams.map((c, i) => ({
    team1: c.sourceName,
    team2: teams[(i + 1) % teams.length]!.sourceName,
  }));
  const input = { name: l.sourceName + ' 2026/27', matches };
  expect(participants(input, l, season).size).toBe(20);
  expect(() => participants(input, l, '2025-26')).toThrow();
  expect(() =>
    participants({ ...input, matches: matches.slice(2) }, l, season),
  ).toThrow();
  expect(() =>
    participants(
      {
        ...input,
        matches: [...matches, { team1: 'unknown', team2: 'unknown' }],
      },
      l,
      season,
    ),
  ).toThrow();
});
