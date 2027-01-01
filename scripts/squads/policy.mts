import {
  key,
  type PlayerRow,
  type SquadReport,
} from '../../src/features/players/model.ts';
import { position } from '../../src/server/data/normalize.ts';
import type { Position } from '../../src/engine/formations.ts';
import { fillable } from '../players/roles.mts';

export interface Sheet {
  code: string;
  player: string;
  team: string;
  name: string;
  number: number | null;
  appearance: boolean;
  match: string;
  day: string;
  starter: boolean;
  role: Position | null;
}
export type Modern = PlayerRow & {
  officialId?: string;
  departed: boolean;
  pitch: string | null;
  aliases: string[];
  heightCm: number | null;
  senior: boolean | null;
  emerging: boolean;
  formal: null;
  confidence: 'review' | 'explicit' | 'repeated' | 'reviewed';
  statisticalConfidence: null;
  gameplay: boolean;
  publication: false;
  matches: string[];
  latestSheet: string | null;
  sheets: string[];
  roleStarts: Pick<Sheet, 'match' | 'day' | 'role'>[];
  membershipBasis: string;
  sources: string[];
  verifiedOn: string;
  conflict: boolean;
  identity: boolean;
};
export type Squad = Omit<SquadReport, 'players'> & {
  players: Modern[];
  unmatched: Sheet[];
};
export function eligible(f: {
  current: boolean;
  independent: boolean;
  emerging: boolean;
  involved: boolean;
  officialSenior: boolean;
  identity: boolean;
  departed: boolean;
}) {
  return (
    f.current &&
    f.identity &&
    !f.departed &&
    (f.officialSenior || (f.independent && (!f.emerging || f.involved)))
  );
}
export function chooseMatch(
  aliases: string[],
  shirt: number | null,
  rows: Sheet[],
) {
  const keys = aliases.map(key).filter((k) => k.length >= 2);
  const ids = new Set(
    rows
      .filter(
        (r) =>
          shirt !== null && r.number === shirt && keys.includes(key(r.name)),
      )
      .map((r) => r.player),
  );
  return ids.size === 1 ? [...ids][0]! : null;
}
export function roleEvidence(
  raw: string | null,
  rows: Sheet[],
  keeper: boolean,
) {
  const labels = (raw ?? '')
    .replace(/\{\{(?:hlist|plainlist)\||\}\}/gi, '')
    .split(/[,;/•|]|\band\b/i)
    .map((s) =>
      position(s.trim().replace(/^central defender$/i, 'centre-back')),
    );
  const slots = new Map<Position, Set<string>>();
  for (const r of rows) {
    if (!r.starter || !r.role || !r.appearance) continue;
    const days = slots.get(r.role) ?? new Set<string>();
    days.add(r.day);
    slots.set(r.role, days);
  }
  const recurring = [...slots]
    .filter(([, days]) => days.size >= 3)
    .sort((a, b) => b[1].size - a[1].size)
    .map(([r]) => r);
  const primary = labels[0] ?? recurring[0] ?? (keeper ? 'GK' : null);
  const positions = [
    ...new Set([...labels, ...recurring].filter((r): r is Position => !!r)),
  ];
  const conflict = positions.some((p) => (p === 'GK') !== keeper);
  return {
    explicit: !!labels[0] || keeper,
    tied:
      !labels[0] &&
      recurring.length > 1 &&
      slots.get(recurring[0]!)!.size === slots.get(recurring[1]!)!.size,
    primary: conflict ? null : primary,
    secondary:
      !primary || conflict ? [] : positions.filter((p) => p !== primary),
    conflict,
    recurring,
  };
}
export function reconcile(squads: Squad[]) {
  const groups = new Map<string, Set<Modern>>();
  for (const s of squads)
    for (const p of s.players as Modern[]) {
      if (p.departed) continue;
      for (const ref of [
        p.id,
        p.external,
        p.pitch,
        p.born ? key(p.name) + p.born : null,
      ]) {
        if (!ref) continue;
        const group = groups.get(ref) ?? new Set<Modern>();
        group.add(p);
        groups.set(ref, group);
      }
    }
  for (const group of groups.values())
    if (group.size > 1)
      for (const p of group) {
        p.member = p.ready = p.gameplay = false;
        p.conflict = true;
        if (!p.review.includes('Conflicting identity or club'))
          p.review.push('Conflicting identity or club');
      }
  const otherSheets = new Map<string, Sheet>();
  for (const s of squads)
    for (const row of s.unmatched ?? []) {
      const latest = otherSheets.get(row.player);
      if (!latest || row.day > latest.day) otherSheets.set(row.player, row);
    }
  for (const s of squads)
    for (const p of s.players) {
      const other = p.pitch && otherSheets.get(p.pitch);
      if (
        p.member &&
        other &&
        other.code !== s.code &&
        p.latestSheet &&
        other.day >= p.latestSheet
      ) {
        p.conflict = true;
        p.member = p.ready = p.gameplay = false;
        p.review.push('Check newer team sheet at ' + other.code);
      }
    }
  for (const s of squads) {
    s.formations = fillable(s.players);
    s.duplicates = s.players.filter((p) =>
      p.review.includes('Conflicting identity or club'),
    ).length;
  }
  return squads;
}
