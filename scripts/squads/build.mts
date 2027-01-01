import { existsSync, readFileSync } from 'node:fs';
import { fileFor } from '../pitch/client.mts';
import { type Club, terms, fold } from '../../src/data/clubs/catalogue.ts';
import {
  key,
  type Candidate,
  type Evidence,
  type Batch,
  type SquadReport,
} from '../../src/features/players/model.ts';
import { type Position } from '../../src/engine/formations.ts';
import { position, date } from '../../src/server/data/normalize.ts';
import {
  type Modern,
  type Sheet,
  type Squad,
  eligible,
  roleEvidence,
  chooseMatch,
} from './policy.mts';

export const root = '.private-data/modern/';
export function read<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8'));
}
interface Bio extends Evidence {
  qid: string;
  title: string;
  name: string | null;
  full: string | null;
  born: string | null;
  position: string | null;
  height: number | null;
  team: string | null;
  number: string | null;
}
interface Decision {
  parent?: string;
  official?: string;
  seniorList?: string;
  appearance?: string;
  emerging?: boolean;
  number?: number;
  roles?: Position[];
  roleURL?: string;
  reason?: string;
  departed?: boolean;
  pitch?: string;
  alias?: string;
}
type Reviews = Record<string, Record<string, Decision> & { add?: Candidate[] }>;
function optional<T>(file: string) {
  return existsSync(file) ? read<T>(file) : null;
}
function normalized(value: string | null | undefined) {
  return value && !/[<>{}[\]|]/.test(value)
    ? value.trim().normalize('NFC')
    : null;
}
const variants: Record<string, string[]> = {
  SAS: ['Sassuollo'],
  PAD: ['SC Paderborn'],
  ELV: ['SV Elversberg'],
  HOF: ['TSG Hoffenheim'],
  LIL: ['LOSC Lille'],
  DEP: ['Deportivo A Coruña'],
  RAC: ['Racing de Santander'],
  CEL: ['Celta'],
  BET: ['Betis'],
};
export function build(c: Club): Squad {
  const batch = read<Batch>(root + 'lists/' + c.code + '.json');
  const reviews = optional<Reviews>(root + 'reviews.json')?.[c.code];
  const pilot = optional<SquadReport[]>(
    '.private-data/pilot/explorer.json',
  )?.find((r) => r.code === c.code);
  const rows = read<Sheet[]>(root + c.leagueId + '.json').filter(
    (r) => r.code === c.code,
  );
  if (
    !rows.length ||
    batch.code !== c.code ||
    !batch.rows.length ||
    !batch.source.url.startsWith('https://en.wikipedia.org/w/index.php?oldid=')
  )
    throw Error('Missing evidence ' + c.code);
  const groups = { GK: 0, DF: 0, MF: 0, FW: 0 };
  const players: Modern[] = [];
  for (const r of [...batch.rows, ...(reviews?.add ?? [])]) {
    if (
      !Object.hasOwn(groups, r.group) ||
      !r.name.trim() ||
      (r.number !== null &&
        (!Number.isInteger(r.number) || r.number <= 0 || r.number > 999))
    )
      throw Error('Invalid row ' + c.code);
    groups[r.group]++;
    const bio = r.link
      ? optional<Bio>(root + 'profiles/' + fileFor(r.link))
      : null;
    const q = bio?.qid && /^Q[1-9]\d*$/.test(bio.qid) ? bio.qid : null;
    const old = pilot?.players.find((p) =>
      q
        ? p.external === q
        : !p.external && p.number === r.number && key(p.name) === key(r.name),
    );
    const d: Decision = reviews?.[q ?? r.name] ?? {};
    const wd = q
      ? optional<{ dates: string[]; roles: string[] }>(
          root + 'wd/' + q + '.json',
        )
      : null;
    const aliases = [
      ...new Set(
        [
          r.name,
          normalized(bio?.name),
          normalized(bio?.title?.split(' (')[0]),
          normalized(bio?.full),
          d.alias,
          old?.name,
        ].filter((n): n is string => !!n),
      ),
    ];
    const pitch = d.pitch ?? chooseMatch(aliases, r.number, rows);
    const linked = pitch ? rows.filter((x) => x.player === pitch) : [];
    if (pitch && (!/^p_\w{6}$/.test(pitch) || !linked.length))
      throw Error('Invalid pitch link');
    const id =
      old?.id ??
      (q
        ? 'wd-' + q
        : pitch
          ? 'pa-' + pitch
          : 'pending-' + c.id + '-' + players.length);
    const issues: string[] = [],
      notes: string[] = [];
    const team = normalized(bio?.team?.split(/\s*[,(]/)[0]);
    const names = [...terms(c), ...(variants[c.code] ?? []).map(fold)];
    const same = !!team && names.includes(fold(team));
    const reserve =
      !!team &&
      !same &&
      /( B| II| U-?\d+| Castilla| Atlètic| Primavera| Youth| Academy| Jong)$/i.test(
        team,
      );
    const emerging = d.emerging || reserve;
    const official = !!d.official || !!old?.member;
    const involvement = linked.some((x) => x.appearance) || !!d.appearance;
    const departed =
      !!d.departed ||
      /on loan to|retired|released|departed/i.test(r.note ?? '');
    const conflict = !!team && !same && !reserve && !d.official;
    const independent =
      involvement || official || (same && !!q && linked.length > 0);
    const identity = !!q || !!old || !!pitch;
    const member = eligible({
      identity,
      current: !conflict,
      independent,
      emerging,
      involved: involvement,
      officialSenior: official && (!emerging || !!d.seniorList),
      departed,
    });
    if (!identity) issues.push('Unresolved identity');
    if (!independent) issues.push('Independent current list needed');
    if (conflict) issues.push('Check profile club: ' + team);
    if (departed) issues.push('Departure evidence');
    if (emerging && !member) issues.push('Senior involvement unresolved');
    let born = old?.born ?? bio?.born ?? null;
    if (born) {
      try {
        date(born);
      } catch {
        born = null;
      }
    }
    if (born && wd?.dates.some((x) => x !== born) && !old?.born) {
      born = null;
      notes.push('Birth dates disagree');
    }
    const role = roleEvidence(bio?.position ?? null, linked, r.group === 'GK');
    const selected =
      d.roles ??
      (old?.ready && old.primary ? [old.primary, ...old.secondary] : null);
    if (
      selected?.some((p) => !position(p) || (p === 'GK') !== (r.group === 'GK'))
    )
      throw Error('Invalid role review');
    const hold = !selected && ((!!old?.member && !old.ready) || role.tied);
    const primary = hold ? null : (selected?.[0] ?? role.primary);
    const secondary = primary ? (selected?.slice(1) ?? role.secondary) : [];
    if (!primary)
      issues.push(
        hold || role.conflict ? 'Role conflict' : 'Precise role needed',
      );
    const parent =
      d.parent ??
      r.note?.match(/on loan from ([^)]+)/i)?.[1] ??
      bio?.team?.match(/on loan from ([^)]+)/i)?.[1] ??
      old?.parent ??
      null;
    const number =
      d.number ??
      ((old && old.number === null) ||
      (linked.length && linked.every((x) => x.number !== r.number))
        ? null
        : r.number);
    if (r.note) notes.push(r.note);
    if (d.reason) notes.push(d.reason);
    if (wd?.roles.length) notes.push('Career labels: ' + wd.roles.join(', '));
    const sources = [
      ...new Set(
        [
          batch.source.url,
          bio?.url,
          q ? 'https://www.wikidata.org/wiki/' + q : null,
          d.official,
          d.seniorList,
          d.appearance,
          old ? pilot?.official : null,
          d.roleURL,
          old?.positionSource,
        ].filter((v): v is string => !!v),
      ),
    ];
    if (sources.some((x) => !x.startsWith('https://')))
      throw Error('Invalid evidence');
    const ready = member && !!primary;
    const matches = linked.filter((x) => x.appearance).map((x) => x.match);
    const repeated =
      !role.explicit && !!primary && role.recurring.includes(primary);
    players.push({
      id,
      departed,
      clubId: c.id,
      leagueId: c.leagueId,
      season: c.season,
      group: r.group,
      name: r.name,
      short: old?.short ?? r.name.split(' ').at(-1)!,
      full: normalized(bio?.full) ?? old?.full ?? null,
      nations: r.nation ? [r.nation] : [],
      number,
      born,
      external: q,
      profile: bio ? { at: bio.at, url: bio.url } : null,
      positionLabel: bio?.position ?? null,
      positionSource:
        d.roleURL ??
        old?.positionSource ??
        (repeated
          ? 'https://api.pitchapi.dev/v1/matches/' +
            linked.find((x) => x.role === primary)!.match +
            '/lineups'
          : (bio?.url ?? batch.source.url)),
      primary,
      secondary,
      member,
      ready,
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
      pitch,
      aliases,
      heightCm: bio?.height ?? null,
      senior: involvement ? true : null,
      emerging,
      formal: null,
      confidence: !primary
        ? 'review'
        : selected
          ? 'reviewed'
          : repeated
            ? 'repeated'
            : 'explicit',
      statisticalConfidence: null,
      gameplay: ready,
      publication: false,
      matches,
      roleStarts: linked
        .filter((x) => x.appearance && x.starter && x.role)
        .map(({ match, day, role }) => ({ match, day, role })),
      membershipBasis: official
        ? 'official'
        : involvement
          ? 'list and appearance'
          : independent
            ? 'list, profile and bench'
            : 'unconfirmed',
      latestSheet:
        linked
          .map((x) => x.day)
          .sort()
          .at(-1) ?? null,
      sheets: linked.map((x) => x.match),
      sources,
      verifiedOn: batch.source.at.slice(0, 10),
      identity,
      conflict,
    });
  }
  const used = new Set(players.map((p) => p.pitch));
  const unmatched = [
    ...new Map(
      rows
        .filter((r) => !used.has(r.player))
        .sort((a, b) => a.day.localeCompare(b.day))
        .map((r) => [r.player, r]),
    ).values(),
  ];
  return {
    code: c.code,
    source: batch.source,
    official: pilot?.official ?? null,
    checked: batch.source.at.slice(0, 10),
    sourceCount: players.length,
    listed: null,
    extra: unmatched.map((p) => p.name),
    players,
    unmatched,
    formations: [],
    rejected: [],
    groups,
    duplicates: 0,
    publication: 'blocked',
  };
}
