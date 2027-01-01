import {
  summarize,
  ratios,
  type Game,
} from '../../src/features/players/performance.ts';
export function zeroSupported(
  reconciled: boolean,
  shots: number,
  s: Game['stats'],
) {
  return (
    reconciled &&
    shots === 0 &&
    s.total_shots == null &&
    s.minutes_played != null &&
    s.minutes_played > 0 &&
    s.accurate_passes != null &&
    s.goals === 0 &&
    [
      s.ShotsOnTarget,
      s.ShotsOffTarget,
      s.expected_goals,
      s.blocked_shots,
    ].every((x) => x == null || x === 0)
  );
}
export function calculate(games: Game[]) {
  if (
    !games.length ||
    new Set(games.map((g) => g.match)).size !== games.length ||
    new Set(games.map((g) => g.season)).size !== 1
  )
    throw Error('Invalid aggregate scope');
  const keys = new Set([
    ...games.flatMap((g) => Object.keys(g.stats)),
    ...Object.keys(ratios),
  ]);
  const metrics = Object.fromEntries(
    [...keys]
      .filter(
        (k) =>
          k in ratios ||
          !/(rating|fantasy|physical_metrics|accuracy|_pct|avg_|claim_rate|adv.minutes)/.test(
            k,
          ),
      )
      .map((k) => {
        const m = summarize(games, k);
        if (
          k in ratios &&
          k !== 'xgPerShot' &&
          m.value != null &&
          (m.value < 0 || m.value > 100)
        )
          throw Error('Invalid percentage');
        return [k, m];
      }),
  );
  return {
    starts: games.filter((g) => g.starter).length,
    appearances: games.length,
    metrics,
  };
}
