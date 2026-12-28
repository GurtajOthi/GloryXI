import { createHash } from 'node:crypto';
import { findClub } from '../../src/data/clubs/catalogue.ts';
import { date, position } from '../../src/server/data/normalize.ts';
import {
  key,
  nation,
  pilots,
  type Batch,
  type PlayerRow,
  type Review,
  type SquadReport,
  type Evidence,
} from '../../src/features/players/model.ts';
import { fillable, rolesFromLabel } from './roles.mts';

export type Supplement = Record<string, [string | null, string][]>;
export const fingerprint = (data: unknown) =>
  createHash('sha256').update(JSON.stringify(data)).digest('hex');
export const official: Record<string, string> = {
  ARS: 'https://www.premierleague.com/en/clubs/3/arsenal/squad?se=27',
  BAR: 'https://www.fcbarcelona.com/en/football/first-team/players',
  UDI: 'https://www.udinese.it/squadre/prima-squadra',
  BVB: 'https://www.bundesliga.com/en/bundesliga/clubs/borussia-dortmund/squad',
  LMS: 'https://www.lemansfc.fr/index.php?section=equipes-masculines',
};
function evidence(e: Evidence) {
  if (
    !/^https:\/\/en\.wikipedia\.org\/w\/index\.php\?oldid=\d+$/.test(e.url) ||
    !Number.isFinite(Date.parse(e.at))
  )
    throw Error('Missing source evidence');
  return date(e.at.slice(0, 10));
}
const clean = (s: string) => s.trim().normalize('NFC').replace(/\s+/g, ' ');
export function reconcile(
  batch: Batch,
  wd: Supplement = {},
  review?: Review,
): SquadReport {
  const { code, rows, source } = batch;
  const asOf = evidence(source);
  const club = findClub(code);
  if (
    !club ||
    !pilots.includes(code) ||
    !rows.length ||
    asOf < '2026-07-01' ||
    asOf > '2027-06-30'
  )
    throw Error('Invalid pilot batch');
  if (
    review &&
    (review.fingerprint !== fingerprint([batch, wd]) ||
      review.official !== official[code] ||
      date(review.date) !== asOf ||
      review.listed !== rows.length + review.extra.length)
  )
    throw Error('Review does not match evidence');
  const players: PlayerRow[] = [],
    rejected: string[] = [];
  const groups = { GK: 0, DF: 0, MF: 0, FW: 0 };
  const seen = new Set<string>();
  let duplicates = 0;
  for (const [index, r] of rows.entries()) {
    try {
      const bio = r.bio,
        name = clean(r.name),
        shirt = r.number;
      if (
        !name ||
        !Object.hasOwn(groups, r.group) ||
        (shirt !== null &&
          (!Number.isInteger(shirt) || shirt < 1 || shirt > 999))
      )
        throw Error('Invalid name, group or shirt');
      if (bio) evidence(bio.source);
      const q = bio?.qid;
      if (q && !/^Q[1-9]\d*$/.test(q)) throw Error('Invalid identity');
      const local = review?.identities[name];
      if (
        local &&
        (q ||
          !/^local-[a-f0-9-]{36}$/.test(local) ||
          !review?.corrections[name]?.born)
      )
        throw Error(
          'Curated identity requires an independent key and dated evidence',
        );
      const external = q || local || null;
      if (external && seen.has(external)) {
        duplicates++;
        throw Error('Duplicate external ID');
      }
      if (external) seen.add(external);
      const correction = review?.corrections[name];
      if (
        correction &&
        (!correction.evidence.startsWith('https://') || !correction.reason)
      )
        throw Error('Missing correction evidence');
      const issues: string[] = [],
        notes: string[] = [];
      const nations = r.nation ? [r.nation.trim().toUpperCase()] : [];
      nations.forEach(nation);
      if (!nations.length) issues.push('Missing sporting nationality');
      if (!external) issues.push('Unresolved identity');
      if (!review) issues.push('No current manual check');
      const exception = review?.exceptions[name];

      if (bio?.team && key(bio.team.split(/[,(]/)[0]!) !== key(club.name))
        issues.push('Other team on profile: ' + bio.team);
      const parent = r.note?.match(/on loan from ([^)]+)/i)?.[1] ?? null;
      if (r.note && /loan to|^\(at |released|departed/i.test(r.note))
        issues.push('Outgoing registration');
      if (parent) notes.push('On loan from ' + parent);
      let number = shirt;
      if (bio?.number && Number(bio.number) !== shirt) {
        notes.push('Shirt conflict: list ' + shirt + ', profile ' + bio.number);
        number = null;
      }
      let born = bio?.born ? date(bio.born) : null;
      if (born && born >= asOf) throw Error('Invalid birth date');
      const dates = q
        ? [...new Set((wd[q] ?? []).map((v) => v[1]).filter(Boolean))]
        : [];
      if (dates.some((v) => v !== born)) {
        notes.push(
          'DOB conflict: biography ' + born + ', Wikidata ' + dates.join(' / '),
        );
        born = null;
        if (!correction?.born) issues.push('Conflicting birth dates');
      }
      if (correction?.born) born = date(correction.born);
      if (born && born >= asOf) throw Error('Invalid corrected birth date');
      if (correction) notes.push(correction.reason);
      const member = issues.length === 0;
      if (exception) issues.push(exception);
      const label = bio?.position ?? (r.group === 'GK' ? 'Goalkeeper' : null);
      const mapped = rolesFromLabel(label);
      const primary = correction?.roles?.[0] ?? mapped.primary;
      const secondary = correction?.roles?.slice(1) ?? mapped.secondary;
      if (!primary) issues.push('Primary role needs evidence');
      if (
        (primary &&
          (!position(primary) || (primary === 'GK') !== (r.group === 'GK'))) ||
        secondary.some(
          (p) =>
            !position(p) || p === 'GK' || primary === 'GK' || p === primary,
        )
      )
        throw Error('Contradictory role');
      const short = name.split(' ').at(-1)!;
      const id =
        local ?? (external ? 'candidate-' + external : 'unresolved-' + index);
      players.push({
        id,
        name,
        full: bio?.full ? clean(bio.full) : null,
        short,
        number,
        clubId: club.id,
        leagueId: club.leagueId,
        season: club.season,
        group: r.group,
        nations,
        born,
        external: q ?? null,
        profile: bio?.source ?? null,
        positionLabel: label,
        positionSource: correction?.evidence ?? bio?.source.url ?? source.url,
        primary: exception ? null : primary,
        secondary: exception ? [] : secondary,
        member,
        ready: issues.length === 0,
        review: issues,
        notes,
        parent,
        loan: parent ? true : null,
        starts: null,
        ends: null,
        foot: null,
        portrait: null,
        commons: null,
        assetStatus: 'unreviewed',
      });
      groups[r.group]++;
    } catch (e) {
      rejected.push('Row ' + (index + 1) + ': ' + (e as Error).message);
    }
  }
  for (const p of players) {
    if (
      players.some(
        (other) =>
          other !== p &&
          ((p.number !== null && p.number === other.number) ||
            (key(p.full || p.name) === key(other.full || other.name) &&
              (!p.born || !other.born || p.born === other.born))),
      )
    ) {
      p.review.push('Potential duplicate identity or shirt');
      p.ready = p.member = false;
      duplicates++;
    }
  }
  return {
    code,
    source,
    official: review?.official ?? null,
    checked: review?.date ?? null,
    sourceCount: rows.length,
    listed: review?.listed ?? null,
    extra: review?.extra ?? [],
    players,
    formations: fillable(players),
    rejected,
    groups,
    duplicates,
    publication: 'blocked',
  };
}
