import { list, record, type RecordData } from '../pitch/client.mts';
import { statLine } from '../pitch/measure.mts';
import type { Metrics } from '../../src/features/players/performance.ts';
export function flatten(
  input: RecordData,
  stats: Metrics = {},
  prefix = 'adv.',
) {
  for (const [k, v] of Object.entries(input)) {
    if (k === 'player' || v == null) continue;
    if (typeof v === 'number' && Number.isFinite(v)) stats[prefix + k] = v;
    else if (typeof v === 'object') flatten(record(v), stats, prefix + k + '.');
  }
  return stats;
}
export function values(groups: unknown) {
  for (const g of list(groups))
    for (const entry of Object.values(record(g.stats))) {
      const e = record(entry);
      if (!e.key || !e.stat) continue;
      for (const v of Object.values(record(e.stat)))
        if (typeof v !== 'string' && v != null && !Number.isFinite(v))
          throw Error('Invalid stat');
      for (const key of ['value', 'total'])
        if (
          record(e.stat)[key] != null &&
          !Number.isFinite(record(e.stat)[key])
        )
          throw Error('Unexpected numeric shape');
    }
  const s = statLine(groups);
  for (const [k, v] of Object.entries(s))
    if (k.endsWith('_total') && v < (s[k.slice(0, -6)] ?? 0))
      throw Error('Invalid denominator ' + k);
  if (
    s.minutes_played != null &&
    (!Number.isInteger(s.minutes_played) ||
      s.minutes_played < 0 ||
      s.minutes_played > 130)
  )
    throw Error('Minutes');
  return s;
}
export function enrich(
  s: Metrics,
  pid: string,
  team: string,
  shots: RecordData[],
  keeper: boolean,
  full: boolean,
) {
  const valid = shots.filter(
    (x) => x.event_type !== 'OwnGoal' && x.situation !== 'OwnGoal',
  );
  const own = valid.filter(
    (x) => record(x.player).id === pid && x.team_id === team,
  );
  const goals = own.filter((x) => x.event_type === 'Goal');
  if (
    own.length === s.total_shots &&
    goals.length === s.goals &&
    own.every((x) => typeof x.is_on_target === 'boolean')
  ) {
    s.attempts = own.length;
    s.onTarget = own.filter((x) => x.is_on_target).length;
    s.shotGoals = goals.length;
    s.penaltyAttempts = own.filter((x) => x.situation === 'Penalty').length;
    s.penaltyGoals = goals.filter((x) => x.situation === 'Penalty').length;
    s.nonPenaltyGoals = goals.length - s.penaltyGoals;
    if (own.every((x) => Number.isFinite(x.expected_goals))) {
      s.shotXg = own.reduce((n, x) => n + Number(x.expected_goals), 0);
      s.aboveExpected = goals.length - s.shotXg;
    }
  }
  if (!keeper) return;
  if (full && s.goals_conceded != null)
    s.cleanSheet = Number(s.goals_conceded === 0);
  const against = valid.filter(
    (x) => x.team_id !== team && x.keeper && record(x.keeper).id === pid,
  );
  const faced = against.filter(
    (x) =>
      x.is_on_target === true &&
      (x.event_type === 'Goal' || x.event_type === 'AttemptSaved'),
  );
  const saves = faced.filter((x) => x.event_type === 'AttemptSaved').length;
  if (
    saves === s.saves &&
    faced.length - saves === s.goals_conceded &&
    faced.length
  ) {
    s.faced = faced.length;
    s.verifiedSaves = saves;
    if (faced.every((x) => Number.isFinite(x.expected_goals_on_target)))
      s.prevented =
        faced.reduce((n, x) => n + Number(x.expected_goals_on_target), 0) -
        s.goals_conceded;
  }
}

export function participation(
  starter: boolean,
  entry?: RecordData,
  exit?: RecordData,
) {
  for (const change of [entry, exit]) {
    if (
      change &&
      (!Number.isInteger(change.minute) || Number(change.minute) < 0)
    )
      throw Error('Invalid event clock');
  }
  if (!starter && !entry) return 'unused';
  if (
    (starter && entry) ||
    (entry && exit && Number(exit.minute) < Number(entry.minute))
  )
    return 'review';
  return 'played';
}
