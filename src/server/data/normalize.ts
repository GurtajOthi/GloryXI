import { roles, type Position } from '../../engine/formations.ts';
import {
  metrics,
  type Candidate,
  type Source,
  type Person,
  type ReferenceMap,
  type Totals,
} from './provider.ts';

function required(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim())
    throw Error('Missing or invalid ' + field);
  return value.trim().normalize('NFC');
}
export function date(value: unknown) {
  const text = required(value, 'date');
  if (
    !/^\d{4}-\d\d-\d\d$/.test(text) ||
    !Number.isFinite(Date.parse(text)) ||
    new Date(text).toISOString().slice(0, 10) !== text
  )
    throw Error('Invalid date');
  return text;
}
export function checkSource(source: Source) {
  for (const field of ['id', 'provider', 'licence', 'retrievedAt'] as const)
    required(source[field], field);
  const url = new URL(source.url);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    typeof source.attribution !== 'string'
  )
    throw Error('Invalid provenance');
  date(source.retrievedAt.slice(0, 10));
  if (
    !/T.*(Z|[+-]\d\d:\d\d)$/.test(source.retrievedAt) ||
    !Number.isFinite(Date.parse(source.retrievedAt))
  )
    throw Error('Invalid retrieval timestamp');
  if (source.storageAllowed !== true || source.verification !== 'verified')
    throw Error('Storage not cleared');
}
const aliases = new Map<string, Position>([
  ['GOALKEEPER', 'GK'],
  ['CENTRE BACK', 'CB'],
  ['CENTER BACK', 'CB'],
  ['RIGHT WING BACK', 'RWB'],
  ['LEFT WING BACK', 'LWB'],
  ['DEFENSIVE MIDFIELDER', 'CDM'],
  ['CENTRAL MIDFIELDER', 'CM'],
  ['ATTACKING MIDFIELDER', 'CAM'],
  ['RIGHT MIDFIELDER', 'RM'],
  ['LEFT MIDFIELDER', 'LM'],
  ['RIGHT WINGER', 'RW'],
  ['LEFT WINGER', 'LW'],
  ['SECOND STRIKER', 'CF'],
  ['CENTRE FORWARD', 'CF'],
  ['CENTER FORWARD', 'CF'],
  ['RIGHT BACK', 'RB'],
  ['LEFT BACK', 'LB'],
  ['STRIKER', 'ST'],
]);
export function position(raw: unknown): Position | null {
  if (typeof raw !== 'string') return null;
  const key = raw
    .trim()
    .toUpperCase()
    .replace(/[\s‐‑–-]+/g, ' ');
  return Object.hasOwn(roles, key)
    ? (key as Position)
    : (aliases.get(key) ?? null);
}
export function normalizePlayer(
  input: Candidate,
  source: Source,
  refs: ReferenceMap,
) {
  checkSource(source);
  const key =
    typeof input.externalId === 'number' &&
    Number.isSafeInteger(input.externalId)
      ? String(input.externalId)
      : required(input.externalId, 'external ID');
  const id = refs.get(source.id)?.get(key);
  if (!id) throw Error('Unrecognized provider identity');
  const nations = input.nationalities ?? [];
  if (!Array.isArray(nations)) throw Error('Invalid nationalities');
  const person: Person = {
    id,
    fullName: required(input.fullName, 'name'),
    displayName: required(input.displayName, 'display name'),
    nationalities: [...new Set(nations.map((n) => required(n, 'nationality')))],
  };
  if (input.born != null) {
    person.born = date(input.born);
    if (person.born > source.retrievedAt.slice(0, 10))
      throw Error('Future birth date');
  }
  const other = input.secondary ?? [];
  if (!Array.isArray(other)) throw Error('Invalid secondary roles');
  const primary = position(input.primary);
  const secondary = [...new Set(other.map(position))].filter(
    (p) => p !== primary,
  );
  if (
    !primary ||
    secondary.some((p) => !p || (p === 'GK') !== (primary === 'GK'))
  )
    return {
      status: 'review',
      person,
      reason: 'Unknown or contradictory position',
      sourceId: source.id,
    } as const;
  return {
    status: 'normalized',
    person,
    primary,
    secondary: secondary as Position[],
    sourceId: source.id,
  } as const;
}
export function normalizeTotals(input: unknown): Totals {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw Error('Invalid statistics');
  const result = {} as Totals;
  for (const metric of metrics) {
    const n = (input as Record<string, unknown>)[metric];
    if (
      n != null &&
      (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0)
    )
      throw Error('Invalid ' + metric);
    result[metric] = n ?? null;
  }
  const { starts, appearances, minutes, cleanSheets } = result;
  if (
    appearances !== null &&
    ((starts ?? 0) > appearances ||
      (cleanSheets ?? 0) > appearances ||
      (appearances === 0 && minutes))
  )
    throw Error('Conflicting statistics');
  return result;
}
