import { catalogue, relegated, validate } from '../../data/clubs/catalogue.ts';
import {
  competitions,
  fixtureUrl,
  previous,
  season,
  type Competition,
} from '../../data/clubs/leagues.ts';
export function participants(data: unknown, league: Competition, year: string) {
  const input = data as {
    name: string;
    matches: { team1: string; team2: string }[];
  };
  if (
    ![previous, season].includes(year) ||
    input?.name !== league.sourceName + ' ' + year.replace('-', '/') ||
    !Array.isArray(input.matches)
  )
    throw Error('Wrong source or season ' + league.id);
  const names = new Set<string>();
  for (const m of input.matches) {
    if (!m || m.team1 === m.team2) throw Error('Invalid match');
    for (const s of [m.team1, m.team2]) {
      if (typeof s !== 'string' || !s.trim()) throw Error('Invalid team');
      names.add(s.trim().normalize('NFC'));
    }
  }
  const expected =
    year === season
      ? catalogue
      : [...catalogue.filter((c) => !c.promoted), ...relegated];
  const missing = expected.filter(
    (c) => c.leagueId === league.id && !names.has(c.sourceName),
  );
  if (names.size !== league.count || missing.length)
    throw Error(
      `${league.id} ${year} membership mismatch (${names.size}), missing ${missing.map((c) => c.sourceName).join(', ')}`,
    );
  return names;
}
export async function verifyFixtures() {
  validate();
  for (const l of competitions) {
    for (const year of [previous, season]) {
      const response = await fetch(fixtureUrl(l, year), {
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw Error('OpenFootball ' + response.status);
      const names = participants(await response.json(), l, year);
      console.log(year, l.name, names.size);
    }
  }
}
