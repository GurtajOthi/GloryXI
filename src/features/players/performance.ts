export type Metrics = Record<string, number>;
export type Game = {
  flags?: string[];
  source?: Record<string, string>;
  match: string;
  season: string;
  league: string;
  club: string;
  date: string;
  fixture: string;
  starter: boolean;
  stats: Metrics;
};
export const ratios: Record<string, [string, string]> = {
  passing: ['accurate_passes', 'accurate_passes_total'],
  longAccuracy: ['long_balls_accurate', 'long_balls_accurate_total'],
  aerial: ['aerials_won', 'aerials_won_total'],
  ground: ['ground_duels_won', 'ground_duels_won_total'],
  takeOns: ['dribbles_succeeded', 'dribbles_succeeded_total'],
  conversion: ['shotGoals', 'attempts'],
  accuracy: ['onTarget', 'attempts'],
  saveRate: ['verifiedSaves', 'faced'],
  xgPerShot: ['shotXg', 'attempts'],
};
export function divide(a: number, b: number, scale = 1) {
  const n = (a * scale) / b;
  return b > 0 && Number.isFinite(n) ? n : null;
}
export function summarize(games: Game[], key: string) {
  const pair = ratios[key];
  const rows = games.filter(({ stats: s }) =>
    (pair ?? [key]).every((k) => Number.isFinite(s[k])),
  );
  const sum = (k: string) => rows.reduce((n, g) => n + g.stats[k]!, 0);
  const count = rows.length;
  const numerator = sum(pair?.[0] ?? key);
  const opportunities = pair ? sum(pair[1]) : null;
  const minutes =
    count && rows.every((g) => g.stats.minutes_played != null)
      ? sum('minutes_played')
      : null;
  const value = !count
    ? null
    : pair
      ? divide(numerator, opportunities!, key === 'xgPerShot' ? 1 : 100)
      : numerator;
  const starts = rows.filter((g) => g.starter);
  return {
    count,
    minutes,
    opportunities,
    value,
    complete: count === games.length && count > 0,
    per90: !pair && minutes !== null ? divide(numerator, minutes, 90) : null,
    perAppearance: !pair ? divide(numerator, count) : null,
    perStart: !pair
      ? divide(
          starts.reduce((n, g) => n + g.stats[key]!, 0),
          starts.length,
        )
      : null,
  };
}
export function weightedMean(samples: { value: number; minutes: number }[]) {
  if (samples.some((s) => s.minutes < 0)) throw Error('Invalid exposure');
  return divide(
    samples.reduce((n, s) => n + s.value * s.minutes, 0),
    samples.reduce((n, s) => n + s.minutes, 0),
  );
}
export function recent(games: Game[], n = 5) {
  return [...games].sort((a, b) => b.date.localeCompare(a.date)).slice(0, n);
}
