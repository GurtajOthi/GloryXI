import { summarize, type Game } from './performance.ts';
export const currentSeason = '2026/2027',
  priorSeason = '2025/2026';
export const observedDay = '2027-01-01';
export const windows = {
  current: '2026/27',
  prior: '2025/26',
  last3: 'Last 3',
  last5: 'Last 5',
  last10: 'Last 10',
  days30: '30 days',
  days60: '60 days',
  days90: '90 days',
  before: 'Earlier this season',
  preceding: 'Previous 5',
};
export type WindowKey = keyof typeof windows;

function day(value: string) {
  const timestamp = Date.parse(value + 'T00:00:00Z');
  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== value
  )
    throw Error('Invalid day');
  return timestamp;
}
// Cutoffs are inclusive UTC calendar days. Input must be confirmed appearances.
export function selectWindow(
  input: Game[],
  key: WindowKey,
  asOf = observedDay,
) {
  const end = day(asOf);
  const played = input
    .filter((g) => day(g.date) <= end)
    .sort(
      (a, b) => b.date.localeCompare(a.date) || a.match.localeCompare(b.match),
    );
  if (new Set(played.map((g) => g.match)).size !== played.length)
    throw Error('Duplicate appearance');
  const season = played.filter((g) => g.season === currentSeason);
  switch (key) {
    case 'current':
      return season;
    case 'prior':
      return played.filter((g) => g.season === priorSeason);
    case 'before':
      return season.slice(5);
    case 'preceding':
      return played.slice(5, 10);
    case 'last3':
    case 'last5':
    case 'last10':
      return played.slice(0, Number(key.slice(4)));
    default:
      return played.filter(
        (g) => day(g.date) > end - Number(key.slice(4)) * 86400000,
      );
  }
}
export function teamWindow(
  input: Game[],
  fixtures: Pick<Game, 'club' | 'date' | 'match'>[],
  club: string,
  asOf: string,
) {
  const played = input.filter((g) => day(g.date) <= day(asOf));
  const schedule = fixtures
    .filter((f) => f.club === club && day(f.date) <= day(asOf))
    .sort((a, b) => b.date.localeCompare(a.date));
  const last = schedule.slice(0, 5);
  if (new Set(last.map((f) => f.match)).size !== last.length)
    throw Error('Duplicate fixture');
  return last.map((f) => ({
    fixture: f.match,
    appearance:
      played.find((g) => g.club === club && g.match === f.match) ?? null,
  }));
}
export const trendKeys = [
  'goals',
  'assists',
  'expected_goals',
  'expected_assists',
  'adv.passing.key_passes',
  'conversion',
  'passing',
  'takeOns',
  'defensive_actions',
  'ground',
  'aerial',
  'saveRate',
  'prevented',
];
export function evidence(games: Game[], keys = trendKeys) {
  const timed = games.filter((g) => g.stats.minutes_played != null);
  const minutes = timed.reduce((s, g) => s + g.stats.minutes_played!, 0);
  return {
    apps: games.length,
    starts: games.filter((g) => g.starter).length,
    timed: timed.length,
    minutes,
    sample: !games.length
      ? 'No evidence'
      : timed.length !== games.length
        ? 'Partial exposure'
        : minutes < 450
          ? 'Limited minutes'
          : '450+ minutes',
    metrics: Object.fromEntries(keys.map((k) => [k, summarize(games, k)])),
  };
}
