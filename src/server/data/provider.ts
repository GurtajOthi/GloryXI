import type { Position } from '@/engine/formations';
export type Review = 'pending' | 'verified' | 'rejected';
export interface Source {
  id: string;
  provider: string;
  url: string;
  retrievedAt: string;
  verification: Review;
  licence: string;
  attribution: string;
  storageAllowed: boolean;
  publicationAllowed: boolean;
}
export interface League {
  id: string;
  displayName: string;
  country: string;
  countryCode: string;
  tier: number;
  active: boolean;
}
export interface Season {
  id: string;
  displayName: string;
  starts: string;
  ends: string;
  active: boolean;
}
export interface Club {
  id: string;
  officialName: string;
  shortName: string;
  abbreviation: string;
  country: string;
  primaryColour?: string;
  secondaryColour?: string;
  authorizedCrest?: string;
  active: boolean;
}
export interface Participation {
  clubId: string;
  leagueId: string;
  seasonId: string;
  status: 'participating' | 'withdrawn' | 'pending';
}
export interface Person {
  id: string;
  fullName: string;
  displayName: string;
  shortName?: string;
  nationalities: string[];
  born?: string;
  foot?: 'left' | 'right' | 'both';
  authorizedPortrait?: string;
}
export interface Registration {
  id: string;
  playerId: string;
  clubId: string;
  seasonId: string;
  starts: string;
  ends: string | null;
  active: boolean;
  loan: boolean;
  shirt?: number;
}
export interface Snapshot {
  id: string;
  seasonId: string;
  asOf: string;
  createdAt: string;
  sourceVersion: string;
  validation: Review;
  publishedAt: string | null;
}
export interface Version {
  id: string;
  playerId: string;
  registrationId: string;
  seasonId: string;
  ratingVersion: string | null;
  eligible: boolean;
  primary: Position;
  secondary: Position[];
  sourceId: string;
  verification: Review;
}
export const metrics = [
  'appearances',
  'starts',
  'minutes',
  'goals',
  'assists',
  'tackles',
  'interceptions',
  'saves',
  'goalsConceded',
  'cleanSheets',
] as const;
export type Totals = Record<(typeof metrics)[number], number | null>;
export type Statistics = Totals & {
  playerId: string;
  clubId: string;
  seasonId: string;
  competitionId: string;
  updatedAt: string;
  advanced?: Record<string, number | null>;
};
export type Operation = {
  competitions: { season: string };
  clubs: { competition: string; season: string };
  squad: { club: string };
  profile: { player: string };
  statistics: { competition: string; season: string };
  transfers: { club: string };
};
export type RawPage<T> = {
  rows: readonly T[];
  nextCursor: string | null;
  source: Source;
};
export interface Provider<T> {
  metadata(): Promise<Source>;
  fetchPage<K extends keyof Operation>(
    operation: K,
    query: Operation[K],
    cursor?: string,
  ): Promise<RawPage<T>>;
  // Each adapter extracts fields, leaving type checks to the common boundary.
  extractPlayer(raw: T): Candidate;
}
export interface Candidate {
  externalId: unknown;
  fullName: unknown;
  displayName: unknown;
  born?: unknown;
  nationalities?: unknown;
  primary: unknown;
  secondary?: unknown;
}
export type ReferenceMap = ReadonlyMap<string, ReadonlyMap<string, string>>;
