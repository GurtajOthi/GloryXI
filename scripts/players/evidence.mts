import { date, position } from '../../src/server/data/normalize.ts';
import type { Position } from '../../src/engine/formations.ts';

export interface Appearance {
  fixture: string;
  player: string;
  club: string;
  day: string;
  role: Position;
  confirmed: boolean;
  start: boolean;
  minutes: number | null;
  source: string;
}
// A review suggestion only. Neither the formation grid nor appearance history
// is proof of a permanent position or an active registration.
export function suggestions(
  rows: Appearance[],
  player: string,
  club: string,
  asOf: string,
) {
  const end = Date.parse(date(asOf));
  const counts = new Map<Position, Set<string>>();
  const seen = new Set<string>();
  for (const r of rows) {
    if (r.player !== player || r.club !== club) continue;
    const age = (end - Date.parse(date(r.day))) / 86400000;
    if (age < 0 || age > 90 || !r.confirmed || !r.start || r.minutes === null)
      continue;
    if (
      !r.fixture.trim() ||
      !Number.isInteger(r.minutes) ||
      r.minutes < 0 ||
      r.minutes > 130 ||
      !position(r.role) ||
      !r.source.startsWith('https://') ||
      seen.has(r.fixture)
    )
      throw Error('Invalid or duplicate start');
    seen.add(r.fixture);
    if (r.minutes < 45) continue;
    const days = counts.get(r.role) ?? new Set<string>();
    days.add(r.day);
    counts.set(r.role, days);
  }
  return [...counts]
    .filter(([, days]) => days.size >= 3)
    .sort((a, b) => b[1].size - a[1].size)
    .map(([role, days]) => ({ role, starts: days.size }));
}

export interface Sample {
  fixture: string;
  player: string;
  season: string;
  minutes: number | null;
  value: number | null;
}
export function summarize(rows: Sample[]) {
  const ids = new Set<string>();
  let minutes: number | null = 0,
    total: number | null = 0;
  if (!rows.length) return { minutes: null, total: null, per90: null };
  for (const r of rows) {
    if (
      !r.fixture ||
      !r.player ||
      !r.season ||
      ids.has(r.fixture) ||
      r.player !== rows[0]!.player ||
      r.season !== rows[0]!.season
    )
      throw Error('Mixed or duplicate observations');
    ids.add(r.fixture);
    if (
      r.minutes !== null &&
      (!Number.isInteger(r.minutes) || r.minutes <= 0 || r.minutes > 130)
    )
      throw Error('Invalid minutes');
    if (r.value !== null && !Number.isFinite(r.value))
      throw Error('Invalid metric');
    minutes =
      minutes === null || r.minutes === null ? null : minutes + r.minutes;
    total = total === null || r.value === null ? null : total + r.value;
  }
  return {
    minutes,
    total,
    per90: minutes && total !== null ? (90 * total) / minutes : null,
  };
}
