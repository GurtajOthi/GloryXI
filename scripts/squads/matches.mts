import { existsSync, mkdirSync } from 'node:fs';
import {
  client,
  folder,
  fileFor,
  list,
  record,
  id,
  save,
} from '../pitch/client.mts';
import { targets } from '../pitch/targets.mts';
import { completed } from '../pitch/fixtures.mts';
import { observed } from './grid.mts';
import { lineup } from '../pitch/measure.mts';
import { findClub, catalogue } from '../../src/data/clubs/catalogue.ts';
const dir = '.private-data/modern';
mkdirSync(dir + '/pitch', { recursive: true });
const cached = client(0);
const league = process.argv[2];
const source = targets.find(
  ([code]) => findClub(code)?.leagueId === league,
)?.[1];
if (!source) throw Error('Select one league');
const fetchNew = client(Number(process.env.PITCH_BUDGET ?? 0), dir + '/pitch');
function get(path: string) {
  return existsSync(folder + '/' + fileFor(path))
    ? cached(path)
    : fetchNew(path);
}
const schedule = await (
  league === 'eng-1' && process.argv.includes('--new-results')
    ? fetchNew
    : cached
)('/leagues/' + source + '/matches?season=2026%2F2027&status=played');
const teams = new Map<string, string>();
const history = new Map<string, string[]>();
const games = list(schedule.matches)
  .filter((m) => completed(m, '2026/2027'))
  .sort((a, b) => String(b.time_utc).localeCompare(String(a.time_utc)));
for (const m of games) {
  for (const t of [record(m.home_team), record(m.away_team)]) {
    const team = id(t.id, 't');
    const c = findClub(
      t.name === 'Deportivo A Coruña' ? 'DEP' : String(t.name),
    );
    if (
      !c ||
      c.leagueId !== league ||
      (teams.has(team) && teams.get(team) !== c.code)
    )
      throw Error('Unmapped club ' + t.name);
    teams.set(team, c.code);
    history.set(team, [...(history.get(team) ?? []), id(m.id, 'm')]);
  }
}
if (
  new Set(teams.values()).size !==
  catalogue.filter((c) => c.leagueId === league).length
)
  throw Error('Incomplete league');
const requested = new Set(
  [...history.values()].flatMap((ids) =>
    ids.slice(
      0,
      process.argv.includes('--season')
        ? ids.length
        : process.argv.includes('--extend')
          ? 10
          : 6,
    ),
  ),
);
const out = [],
  failures: string[] = [];
for (const m of games) {
  const match = id(m.id, 'm');
  if (!requested.has(match)) continue;
  try {
    const path = '/matches/' + match;
    const l = await get(path + '/lineups'),
      e = await get(path + '/events');
    if (l.match_id !== match || e.match_id !== match)
      throw Error('Fixture mismatch');
    const sheet = lineup(l, m);
    const changes = list(e.events).filter(
      (v) => v.event_type === 'substitution',
    );
    const rows = [];
    for (const [player, p] of sheet) {
      const side = record(
        l[record(m.home_team).id === p.team ? 'home' : 'away'],
      );
      const raw = list(p.starter ? side.starters : side.subs).find(
        (a) => a.player_id === player,
      )!;
      const appearance =
        p.starter ||
        changes.some(
          (a) => a.team_id === p.team && record(a.sub_in_player).id === player,
        );
      const off = changes.find((a) => record(a.player).id === player);
      rows.push({
        code: teams.get(p.team),
        player,
        team: p.team,
        name: p.name,
        number: Number(raw.shirt_number) || null,
        appearance,
        match,
        day: String(m.time_utc).slice(0, 10),
        starter: p.starter,
        shape: p.formation,
        slot: p.slot,
        role:
          p.starter && (!off || Number(off.minute) >= 45)
            ? observed(p.formation, p.slot)
            : null,
      });
    }
    out.push(...rows);
  } catch (error) {
    const why = (error as Error).message;
    console.log(match, why.slice(0, 60));
    failures.push(match);
    if (/HTTP 40|budget|limit/.test(why)) break;
  }
}
console.log(league, requested.size, failures.length, out.length);
if (failures.length) throw Error('Incomplete match batch. Resume from cache.');
await save(dir + '/' + league + '.json', out);
