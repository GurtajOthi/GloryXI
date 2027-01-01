import type { Modern, Sheet, Squad } from '../squads/policy.mts';
import { date } from '../../src/server/data/normalize.ts';
import type { Position } from '../../src/engine/formations.ts';
export const dir = '.private-data/reconciliation/';
export const observed = '2027-01-01';
export type Candidates = Record<
  string,
  Record<string, [string, string | null, string | null, string | null]>
>;
export interface Decision {
  profileKey?: boolean;
  official?: string;
  check?: string;
  hold?: string;
  link?: string;
  reason?: string;
  competitive?: boolean;
  role?: Position;
  shirt?: number | null;
  bio?: string;
  person?: string;
  dob?: string;
  parent?: string;
  returned?: boolean;
}
export function confirm(
  d: Decision,
  options: Candidates[string],
  taken: Set<string>,
) {
  if (!d.person || !d.bio || !d.dob || taken.has(d.person)) return false;
  const ids = new Set(
    Object.values(options ?? {})
      .filter((r) => r[2] === date(d.dob))
      .map((r) => r[0]),
  );
  return ids.size === 1 && ids.has(d.person);
}
export function link(p: Modern, code: string, ref: string, rows: Sheet[]) {
  const found = rows.filter((r) => r.player === ref && r.code === code);
  if (p.pitch || !p.number || !found.some((r) => r.number === p.number))
    throw Error('Club, shirt or provider conflict');
  p.pitch = ref;
  p.sheets = found.map((x) => x.match);
  p.matches = found.filter((x) => x.appearance).map((x) => x.match);
  p.latestSheet =
    found
      .map((x) => x.day)
      .sort()
      .at(-1) ?? null;
  if (p.matches.length) p.senior = true;
  p.roleStarts = found
    .filter((x) => x.starter && x.appearance && x.role)
    .map(({ match, day, role }) => ({ match, day, role }));
  p.aliases = [...new Set([...p.aliases, ...found.map((x) => x.name)])];
  if (!p.identity) {
    p.identity = true;
    p.id = 'pa-' + ref;
  }
}
export function memberships(
  base: Squad[],
  games: Sheet[],
  decisions: Record<string, Decision>,
  candidates: Candidates,
) {
  const clubs = structuredClone(base),
    all = clubs.flatMap((s) => s.players);
  const used = new Set(
    all.flatMap((p) => [p.external, p.pitch]).filter((v): v is string => !!v),
  );
  const queue = [];
  for (const s of clubs) {
    for (const p of s.players) {
      if (p.member || p.departed) continue;
      const d = decisions[s.code + '|' + p.name] ?? {};
      const urls = [d.official, d.bio, d.check].filter((v): v is string => !!v);
      if (urls.some((u) => !u.startsWith('https://')))
        throw Error('Invalid evidence');
      p.sources.push(...urls);
      const prior = p.id,
        unknown = !p.identity;
      if (d.person) {
        if (!unknown || !confirm(d, candidates[p.name]!, used))
          throw Error('Unconfirmed identity');
        p.id = 'wd-' + d.person;
        p.external = d.person;
        p.born = d.dob!;
        p.identity = true;
        used.add(d.person);
        p.sources.push('https://www.wikidata.org/wiki/' + d.person);
      }
      if (d.profileKey) {
        if (
          !unknown ||
          p.identity ||
          !d.bio ||
          !d.official ||
          !d.dob ||
          !p.number ||
          used.has(d.bio)
        )
          throw Error('Missing profile corroboration');
        p.id = 'profile-' + prior;
        p.identity = true;
        p.officialId = d.bio;
        p.born = date(d.dob);
        used.add(d.bio);
      }
      if (d.link) {
        if (!d.reason || used.has(d.link)) throw Error('Ambiguous external ID');
        link(p, s.code, d.link, games);
        used.add(d.link);
      }
      if (d.competitive && d.official) p.senior = true;
      if (d.shirt !== undefined) p.number = d.shirt;
      if (d.parent) {
        p.parent = d.parent;
        p.loan = true;
      }
      if (d.returned) {
        p.parent = null;
        p.loan = false;
      }
      const why =
        d.hold ??
        (!p.identity
          ? 'No unique corroborated identity'
          : p.conflict
            ? 'Conflicting clubs'
            : p.emerging && !p.senior
              ? 'Development involvement unresolved'
              : d.official
                ? 'Official club or league evidence plus current list'
                : p.senior
                  ? 'Current list plus reconciled competitive appearance'
                  : 'No independent senior confirmation');
      p.member = !!(
        p.identity &&
        !p.conflict &&
        !d.hold &&
        (!p.emerging || p.senior) &&
        (d.official || p.senior)
      );
      if (p.member)
        p.membershipBasis = d.official ? 'official' : 'list and appearance';
      p.review = p.review.filter(
        (x) =>
          !(
            (p.identity && x === 'Unresolved identity') ||
            (p.member &&
              [
                'Independent current list needed',
                'Senior involvement unresolved',
              ].includes(x))
          ),
      );
      if (!p.member && !p.review.includes(why)) p.review.push(why);
      p.notes.push(observed + ' · ' + why);
      queue.push({
        code: s.code,
        prior,
        name: p.name,
        unknown,
        candidates: Object.values(candidates[p.name] ?? {}),
        resolved: p.identity,
        external: p.external,
        pitch: p.pitch,
        identityBasis: d.profileKey
          ? 'Official profile with matching club, name, shirt and dated birth record'
          : d.person
            ? 'Official same-club profile and unique matching birth date'
            : unknown
              ? (d.reason ?? 'Unresolved')
              : 'Existing permanent ID',
        accepted: p.member,
        why,
        observed,
        urls: p.sources,
      });
    }
    const linked = new Set(s.players.map((p) => p.pitch));
    s.unmatched = s.unmatched.filter((r) => !linked.has(r.player));
    s.extra = s.unmatched.map((r) => r.name);
  }
  return { clubs, queue };
}
export function providerAudit(base: Squad[], clubs: Squad[], games: Sheet[]) {
  const players = clubs.flatMap((s) =>
    s.players.map((p) => ({ p, code: s.code })),
  );
  return base
    .flatMap((s) =>
      s.unmatched.map((row) => {
        const found = players.find((x) => x.p.pitch === row.player);
        const history = games.filter(
          (g) => g.code === s.code && g.player === row.player,
        );
        const apps = history.filter((g) => g.appearance).length;
        const status = found
          ? found.code === s.code
            ? 'same club linked'
            : found.p.latestSheet && row.day < found.p.latestSheet
              ? 'earlier other club'
              : 'chronology conflict'
          : apps
            ? 'appearance without current identity'
            : 'bench only';
        return {
          club: s.code,
          season: s.players[0]!.season,
          team: row.team,
          player: row.player,
          name: row.name,
          latest: row.day,
          fixtures: history.map((x) => x.match),
          apps,
          status,
          listing: found?.code ?? null,
          id: found?.p.id ?? null,
        };
      }),
    )
    .sort(
      (a, b) =>
        Number(b.status === 'earlier other club') -
        Number(a.status === 'earlier other club'),
    );
}

// Verify the archived input set before staging. New observation dates need a new review.
export function validateInputs(
  base: Squad[],
  decisions: Record<string, Decision>,
  exists: (relative: string) => boolean,
) {
  const pending = new Set<string>();
  for (const s of base)
    for (const p of s.players) {
      if (!p.member && !p.departed) pending.add(s.code + '|' + p.name);
      if (!p.external) continue;
      if (
        p.member &&
        (!p.primary || p.confidence === 'repeated' || !p.secondary.length) &&
        !exists(p.external + '.json')
      )
        throw Error('Incomplete French/German cache');
      if (
        (!p.primary || p.confidence === 'repeated') &&
        !exists('extra/' + p.external + '.json')
      )
        throw Error('Incomplete Spanish/Dutch cache');
    }
  for (const k of Object.keys(decisions))
    if (!pending.has(k)) throw Error('Stale review decision');
}
