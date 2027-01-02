import { catalogue } from '@/data/clubs/catalogue';
import { season } from '@/data/clubs/leagues';
import { roles, type FormationSlot } from '@/engine/formations';
import { eligibility, type PlayerVersion, type Squad } from '@/engine/squad';
import { recover, serialize } from '@/engine/recovery';
import { key, type PlayerRow } from '../players/model';

export type Entry = PlayerVersion & {
  shirt: string;
  number: number | null;
  born: string | null;
  nations: string[];
  league: string;
  terms: string;
  minutes: number | null;
  apps: number | null;
  goals?: number | null;
  assists?: number | null;
};
export type Pool = {
  revision: string;
  current: string;
  prior: string;
  normalized: string;
  players: Entry[];
};
export const clubs = new Map(catalogue.map((c) => [c.id, c]));
export function evaluateRoster(
  rows: PlayerRow[],
  revision: string,
  index: Record<string, { minutes: number | null; apps: number }>,
) {
  const players: Entry[] = [];
  const seen = new Set<string>();
  for (const p of rows) {
    const c = clubs.get(p.clubId);
    if (
      !p.member ||
      !p.ready ||
      !p.primary ||
      !c?.active ||
      p.season !== season ||
      c.leagueId !== p.leagueId
    )
      continue;
    if (
      !p.id ||
      seen.has(p.id) ||
      !Object.hasOwn(roles, p.primary) ||
      p.secondary.some((r) => !Object.hasOwn(roles, r))
    )
      throw Error('Review roster identities and positions');
    seen.add(p.id);
    const shirt =
      /^(j[uú]nior|jr\.?|filho)$/i.test(p.short) && p.name.includes(' ')
        ? p.name.split(' ').at(-2)!
        : (p.name.match(
            /\b(?:van der|van de|van|von|de la|de|da|dos|di|del) \S+$/i,
          )?.[0] ??
          (p.short || p.name));
    players.push({
      id: p.id,
      versionId: revision + '/' + p.id,
      displayName: p.name,
      fullName: p.name,
      clubId: c.id,
      club: c.name,
      league: c.leagueId,
      season,
      primary: p.primary,
      secondary: p.secondary,
      source: 'unverified',
      nationality: p.nations.join(' · '),
      nations: p.nations,
      number: p.number,
      born: p.born,
      shirt,
      terms: [
        p.name,
        p.full ?? '',
        p.short,
        ...(p.aliases ?? []),
        c.name,
        c.code,
        c.fullName,
        ...c.aliases,
      ]
        .map(key)
        .join('|'),
      minutes: index[p.id]?.minutes ?? null,
      apps: index[p.id]?.apps ?? null,
    });
  }
  return players.sort((a, b) =>
    a.displayName.localeCompare(b.displayName, 'en'),
  );
}
export const defaults = {
  query: '',
  club: '',
  league: '',
  nation: '',
  primary: '',
  secondary: '',
  fit: '',
  sort: 'Name',
};
export type Filters = typeof defaults;
export const sortKeys = {
  Minutes: 'minutes',
  Appearances: 'apps',
  Goals: 'goals',
  Assists: 'assists',
} as const;
export function measure(p: Entry, sort: string) {
  return Object.hasOwn(sortKeys, sort)
    ? p[sortKeys[sort as keyof typeof sortKeys]]
    : undefined;
}
export function candidates(
  players: Entry[],
  slot: FormationSlot,
  f: Filters,
  requiredClub?: string,
) {
  const q = key(f.query);
  const rows = players.filter((p) => {
    const fit = eligibility(p, slot);
    return (
      fit !== 'incompatible' &&
      (!requiredClub || p.clubId === requiredClub) &&
      (!f.fit || fit === f.fit) &&
      (!f.league || p.league === f.league) &&
      (!f.club || p.clubId === f.club) &&
      (!f.primary || p.primary === f.primary) &&
      (!f.secondary || p.secondary.some((r) => r === f.secondary)) &&
      (!f.nation || p.nations.includes(f.nation)) &&
      p.terms.includes(q)
    );
  });
  if (f.sort === 'Club') rows.sort((a, b) => a.club!.localeCompare(b.club!));
  else if (Object.hasOwn(sortKeys, f.sort))
    rows.sort(
      (a, b) => (measure(b, f.sort) ?? -1) - (measure(a, f.sort) ?? -1),
    );
  return rows;
}
export const storage = 'glory.private-xi.v1';
export function pack(s: Squad, revision: string) {
  return JSON.stringify({ ...JSON.parse(serialize(s)), revision });
}
export function restoreXI(raw: string, pool: Pool) {
  try {
    if (JSON.parse(raw).revision === pool.revision)
      return recover(raw, pool.players);
  } catch {
    return null;
  }
  return null;
}
