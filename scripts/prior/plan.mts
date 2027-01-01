import {
  catalogue,
  findClub,
  relegated,
  fold,
} from '../../src/data/clubs/catalogue.ts';
import { schedule, load, leagues, resources } from '../season/manifest.mts';
import { completed } from '../pitch/fixtures.mts';
import { id, list, record } from '../pitch/client.mts';
export const root = '.private-data/prior',
  cache = root + '/cache',
  season = '2025/2026';
export function historicalClub(name: string) {
  const club = findClub(name);
  if (club && !club.promoted) return club;
  const aliases = [
    'Burnley',
    'West Ham United',
    'Wolverhampton Wanderers',
    'Girona',
    'Mallorca',
    'Real Oviedo',
    'Pisa',
    'Hellas Verona',
    'Cremonese',
    'FC Heidenheim',
    'St. Pauli',
    'Wolfsburg',
    'Metz',
    'Nantes',
  ];
  return relegated.find(
    (c) =>
      c.id ===
      'c' +
        String(97 + aliases.findIndex((x) => fold(x) === fold(name))).padStart(
          3,
          '0',
        ),
  );
}
export function priorFixtures(i: number) {
  const league = leagues[i],
    path = schedule(i).replace('2026%2F2027', '2025%2F2026');
  const data = load(path).data;
  if (
    record(data.league).id !== record(load(schedule(i)).data.league).id ||
    record(data.league).season !== season
  )
    throw Error('Wrong schedule');
  const matches = list(data.matches),
    pairs = new Set(),
    clubs = new Map(),
    expected = [...catalogue.filter((c) => !c.promoted), ...relegated].filter(
      (c) => c.leagueId === league,
    );
  for (const m of matches) {
    if (!completed(m, season)) throw Error('Incomplete fixture');
    const pair = [m.home_team, m.away_team].map((t) => {
      const team = record(t),
        club = historicalClub(String(team.name)),
        pid = id(team.id, 't');
      if (
        !club ||
        club.leagueId !== league ||
        (clubs.has(pid) && clubs.get(pid) !== club.id)
      )
        throw Error('Check ' + team.name);
      clubs.set(pid, club.id);
      return club.id;
    });
    if (pair[0] === pair[1]) throw Error('Self fixture');
    pairs.add(pair.join('/'));
  }
  const n = i < 3 ? 20 : 18;
  if (
    expected.length !== n ||
    clubs.size !== n ||
    new Set(clubs.values()).size !== n ||
    pairs.size !== n * (n - 1) ||
    matches.length !== pairs.size ||
    new Set(matches.map((m) => m.id)).size !== pairs.size
  )
    throw Error('Schedule mismatch');
  return matches;
}
export function paths(i: number) {
  return priorFixtures(i).flatMap((m) =>
    resources.map((k) => '/matches/' + id(m.id, 'm') + '/' + k),
  );
}

// The competition ratified the score at abandonment. No extrapolation to 90.
export function ratifiedEnd(
  date: string,
  clubs: string[],
  home: unknown,
  away: unknown,
) {
  if (date !== '2026-05-17' || clubs.join('/') !== 'c110/c096') return;
  if (home !== 0 || away !== 0) throw Error('Recheck ratified result');
  return 22;
}
