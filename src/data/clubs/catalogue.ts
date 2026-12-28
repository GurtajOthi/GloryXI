import records from './2026-27.json' with { type: 'json' };
import { competitions, season, previous, verifiedAt } from './leagues.ts';

export const patterns = [
  'stripes',
  'solid',
  'sleeves',
  'trim',
  'pinstripes',
  'sash',
  'halves',
  'central',
  'diagonal',
  'band',
  'hoops',
  'cross',
];
export const catalogue = records.map((record) => {
  const league = competitions.find((l) => l.id === record.leagueId);
  if (!league) throw Error('Unknown league ' + record.leagueId);
  const { country, countryCode } =
    record.id === 'c080' ? { country: 'Monaco', countryCode: 'MC' } : league;
  return {
    ...record,
    country,
    countryCode,
    season,
    verifiedAt,
    active: true,
    city: null,
    authorizedCrest: null,
  };
});
export type Club = (typeof catalogue)[number];
export const relegated = [
  ['c097', 'eng-1', 'Burnley FC', 'BUR'],
  ['c098', 'eng-1', 'West Ham United FC', 'WHU'],
  ['c099', 'eng-1', 'Wolverhampton Wanderers FC', 'WOL'],
  ['c100', 'esp-1', 'Girona FC', 'GIR'],
  ['c101', 'esp-1', 'RCD Mallorca', 'MLL'],
  ['c102', 'esp-1', 'Real Oviedo', 'OVI'],
  ['c103', 'ita-1', 'AC Pisa 1909', 'PIS'],
  ['c104', 'ita-1', 'Hellas Verona FC', 'VER'],
  ['c105', 'ita-1', 'US Cremonese', 'CRE'],
  ['c106', 'deu-1', '1. FC Heidenheim 1846', 'HEI'],
  ['c107', 'deu-1', 'FC St. Pauli 1910', 'STP'],
  ['c108', 'deu-1', 'VfL Wolfsburg', 'WOB'],
  ['c109', 'fra-1', 'FC Metz', 'MET'],
  ['c110', 'fra-1', 'FC Nantes', 'NAN'],
].map(([id, leagueId, sourceName, code]) => ({
  id: id!,
  leagueId: leagueId!,
  sourceName: sourceName!,
  code: code!,
  season: previous,
  active: false,
}));
export const fold = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
export const terms = (c: Club) =>
  [c.name, c.fullName, c.shortName, c.code, c.sourceName, ...c.aliases].map(
    fold,
  );
export function participates(c: Pick<Club, 'active' | 'season' | 'leagueId'>) {
  return (
    c.active &&
    c.season === season &&
    competitions.some(
      (l) => l.active && l.id === c.leagueId && l.season === season,
    )
  );
}
export function eligible(ids?: readonly string[], search = '') {
  const key = fold(search);
  return catalogue.filter(
    (c) =>
      participates(c) &&
      (!ids || ids.includes(c.leagueId)) &&
      (!key || terms(c).some((t) => t.includes(key))),
  );
}
export function findClub(query: string) {
  return eligible().find(
    (c) => c.id === query || terms(c).includes(fold(query)),
  );
}
export function validate(clubs = catalogue) {
  const unique = (items: string[]) => new Set(items).size === items.length;
  const all = [...clubs, ...relegated];
  if (
    competitions.length !== 5 ||
    clubs.length !== 96 ||
    !unique(competitions.map((l) => l.id)) ||
    !unique(all.map((c) => c.id)) ||
    !unique(all.map((c) => c.code)) ||
    !unique(all.map((c) => fold(c.sourceName)))
  )
    throw Error('Duplicate or missing identity');
  const lookup = new Map<string, string>();
  const colour = (s: string) => /^#[0-9a-f]{6}$/i.test(s);
  for (const l of competitions) {
    const pool = clubs.filter((c) => c.leagueId === l.id);
    if (
      pool.length !== l.count ||
      pool.filter((c) => c.promoted).length !== (l.id === 'fra-1' ? 2 : 3) ||
      !colour(l.accent) ||
      !l.evidence.startsWith('https://')
    )
      throw Error('Invalid league ' + l.id);
  }
  for (const c of clubs) {
    const l = competitions.find((l) => l.id === c.leagueId);
    if (
      !l ||
      !participates(c) ||
      !/^c\d{3}$/.test(c.id) ||
      !/^[A-Z]{3}$/.test(c.code) ||
      typeof c.promoted !== 'boolean' ||
      !patterns.includes(c.pattern) ||
      ![c.primary, c.secondary, c.accent].every(colour) ||
      c.primary === c.secondary ||
      !/^https:\/\/en\.wikipedia\.org\/wiki\/.+/.test(c.reference) ||
      (c.id === 'c080'
        ? c.countryCode !== 'MC' || c.country !== 'Monaco'
        : c.countryCode !== l.countryCode || c.country !== l.country)
    )
      throw Error('Invalid club ' + c.id);
    for (const key of terms(c)) {
      if (!key || (lookup.has(key) && lookup.get(key) !== c.id))
        throw Error('Invalid or ambiguous name ' + key);
      lookup.set(key, c.id);
    }
  }
}
