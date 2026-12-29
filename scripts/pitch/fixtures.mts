import { type RecordData, id, record } from './client.mts';
export function completed(m: RecordData, season: string, now = Date.now()) {
  const start = Number(season.slice(0, 4));
  if (
    typeof m.time_utc !== 'string' ||
    m.status !== 'finished' ||
    !m.time_utc.endsWith('Z')
  )
    return false;
  const time = Date.parse(m.time_utc);
  return (
    time < Date.UTC(start + 1, 6) &&
    time >= Date.UTC(start, 6) &&
    time < now &&
    [m.score_home, m.score_away].every(
      (v) => Number.isSafeInteger(v) && Number(v) >= 0,
    ) &&
    id(record(m.home_team).id, 't') !== id(record(m.away_team).id, 't')
  );
}
