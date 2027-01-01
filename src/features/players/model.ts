import type { Position } from '../../engine/formations.ts';
export const pilots = ['ARS', 'BAR', 'UDI', 'BVB', 'LMS'];
export type Group = 'GK' | 'DF' | 'MF' | 'FW';
export interface Evidence {
  url: string;
  at: string;
}
export interface Candidate {
  name: string;
  number: number | null;
  group: Group;
  nation: string | null;
  note: string | null;
  link: string | null;
  bio?: {
    source: Evidence;
    qid?: string;
    born: string | null;
    full: string | null;
    position: string | null;
    team: string | null;
    number: string | null;
  };
}
export type Batch = { code: string; source: Evidence; rows: Candidate[] };
export interface Review {
  fingerprint: string;
  date: string;
  official: string;
  listed: number;
  extra: string[];
  exceptions: Record<string, string>;
  identities: Record<string, string>;
  corrections: Record<
    string,
    { evidence: string; reason: string; born?: string; roles?: Position[] }
  >;
}
export interface PlayerRow {
  roleTier?: string;
  providerLinked?: boolean;
  aliases?: string[];
  confidence?: string;
  senior?: boolean | null;
  emerging?: boolean;
  id: string;
  name: string;
  full: string | null;
  short: string;
  number: number | null;
  clubId: string;
  leagueId: string;
  season: string;
  group: Group;
  nations: string[];
  born: string | null;
  external: string | null;
  profile: Evidence | null;
  positionLabel: string | null;
  positionSource: string;
  primary: Position | null;
  secondary: Position[];
  member: boolean;
  ready: boolean;
  review: string[];
  notes: string[];
  parent: string | null;
  loan: boolean | null;
  starts: string | null;
  ends: string | null;
  foot: string | null;
  portrait: null;
  commons: null;
  assetStatus: 'unreviewed';
}
export type SquadReport = {
  code: string;
  source: Evidence;
  official: string | null;
  checked: string | null;
  sourceCount: number;
  listed: number | null;
  extra: string[];
  players: PlayerRow[];
  formations: string[];
  rejected: string[];
  groups: Record<Group, number>;
  duplicates: number;
  publication: 'blocked';
};
export function key(s: string) {
  return s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/ø/g, 'o')
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}]/gu, '');
}
const countries: Record<string, string> = {
  ESP: 'ES',
  ARG: 'AR',
  WAL: 'GB',
  MAR: 'MA',
  HUN: 'HU',
  CAN: 'CA',
  URU: 'UY',
  JPN: 'JP',
  COD: 'CD',
  JAM: 'JM',
  UKR: 'UA',
  BFA: 'BF',
  ISL: 'IS',
  MLI: 'ML',
  KOR: 'KR',
  GAM: 'GM',
  GHA: 'GH',
  TUR: 'TR',
  PAR: 'PY',
  CHI: 'CL',
  ISR: 'IL',
  NIR: 'GB',
  AUS: 'AU',
  ALB: 'AL',
  BIH: 'BA',
  BUL: 'BG',
  CZE: 'CZ',
  UZB: 'UZ',
  NZL: 'NZ',
  MOZ: 'MZ',
  HAI: 'HT',
  MTN: 'MR',
  SVK: 'SK',
  MEX: 'MX',
  GNB: 'GW',
  DOM: 'DO',
  FIN: 'FI',
  TOG: 'TG',
  ROU: 'RO',
  GAB: 'GA',
  RUS: 'RU',
  ANG: 'AO',
  IDN: 'ID',
  VEN: 'VE',
  KEN: 'KE',
  MKD: 'MK',
  GLP: 'GP',
  CPV: 'CV',
  MNE: 'ME',
  NIG: 'NE',
  ZAM: 'ZM',
  ARM: 'AM',
  EQG: 'GQ',
  LTU: 'LT',
  SUR: 'SR',
  TUN: 'TN',
  PER: 'PE',
  BEN: 'BJ',
  SLE: 'SL',
  COM: 'KM',
  PHI: 'PH',
  THA: 'TH',
  EST: 'EE',
  CGO: 'CG',
  CHN: 'CN',
  TAN: 'TZ',
  BDI: 'BI',
  CRC: 'CR',
  KSA: 'SA',
  JOR: 'JO',
  FRA: 'FR',
  ENG: 'GB',
  ECU: 'EC',
  BRA: 'BR',
  NOR: 'NO',
  NED: 'NL',
  SWE: 'SE',
  GRE: 'GR',
  GER: 'DE',
  ITA: 'IT',
  POR: 'PT',
  POL: 'PL',
  DEN: 'DK',
  CRO: 'HR',
  BEL: 'BE',
  EGY: 'EG',
  SUI: 'CH',
  ALG: 'DZ',
  GUI: 'GN',
  AUT: 'AT',
  USA: 'US',
  LUX: 'LU',
  MTQ: 'MQ',
  CTA: 'CF',
  SEN: 'SN',
  SVN: 'SI',
  CIV: 'CI',
  IRL: 'IE',
  COL: 'CO',
  KOS: 'XK',
  GEO: 'GE',
  SCO: 'GB',
  NGA: 'NG',
  CMR: 'CM',
  SRB: 'RS',
};
const display = new Intl.DisplayNames('en', { type: 'region' });
export function nation(code: string) {
  const iso = countries[code];
  if (!iso) throw Error('Unknown sporting nation ' + code);
  const flag =
    code === 'ENG'
      ? '🏴󠁧󠁢󠁥󠁮󠁧󠁿'
      : code === 'SCO'
        ? '🏴󠁧󠁢󠁳󠁣󠁴󠁿'
        : Array.from(iso, (ch) =>
            String.fromCodePoint(127397 + ch.charCodeAt(0)),
          ).join('');
  return (
    flag +
    ' ' +
    (code === 'ENG'
      ? 'England'
      : code === 'SCO'
        ? 'Scotland'
        : code === 'WAL'
          ? 'Wales'
          : code === 'NIR'
            ? 'Northern Ireland'
            : display.of(iso))
  );
}
export function matches(
  p: PlayerRow,
  query: string,
  role: string,
  country: string,
  scope = 'any',
) {
  return (
    (!query.trim() ||
      [p.name, p.full, p.short, ...(p.aliases ?? [])].some(
        (n) => n && key(n).includes(key(query)),
      )) &&
    (!role ||
      (role === 'review'
        ? !p.ready
        : (scope === 'primary'
            ? [p.primary]
            : scope === 'secondary'
              ? p.secondary
              : [p.primary, ...p.secondary]
          ).some((r) => r === role))) &&
    (!country || p.nations.includes(country))
  );
}
