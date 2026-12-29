import { client, folder, id, list, record, save } from './client.mts';
import { lineup, statRows, statLine } from './measure.mts';
import { summarize } from '../players/evidence.mts';
import { readFile } from 'node:fs/promises';
import { completed } from './fixtures.mts';

const get = client(0);
const index = list(JSON.parse(await readFile(folder + '/sample.json', 'utf8')));
if (index.length !== 20 || new Set(index.map((r) => r.match)).size !== 20)
  throw Error('Expected twenty distinct fixtures');
const appearances = [],
  fixtures = [];
for (const item of index) {
  const match = id(item.match, 'm'),
    league = id(item.league, 'l'),
    season = String(item.season);
  const results = await get(
    '/leagues/' +
      league +
      '/matches?season=' +
      encodeURIComponent(season) +
      '&status=played',
  );
  const m = list(results.matches).find((r) => r.id === match);
  if (!m || !completed(m, season)) throw Error('Invalid fixture');
  const teams = [
    id(record(m.home_team).id, 't'),
    id(record(m.away_team).id, 't'),
  ];
  const read = async (suffix: string) => {
    const d = await get('/matches/' + match + '/' + suffix);
    if (suffix !== 'players' && d.match_id !== match)
      throw Error('Wrong fixture');
    return d;
  };
  const sheet = lineup(await read('lineups'), m);
  const basic = statRows(await read('players'), teams);
  const advanced = statRows(await read('advanced/players'), teams);
  const events = list((await read('events')).events);
  const goals = events.filter((e) => e.event_type === 'goal');
  const subs = new Set(
    events
      .filter((e) => e.event_type === 'substitution')
      .map((e) => id(record(e.sub_in_player).id, 'p')),
  );
  const shots = list((await read('shots')).periods).flatMap((p) =>
    list(p.shots),
  );
  const unused = [];
  for (const [player, p] of sheet) {
    const row = basic.get(player),
      a = advanced.get(player);
    if ((row && row.team_id !== p.team) || (a && a.team_id !== p.team))
      throw Error('Team mismatch');
    const values = statLine(row?.stats ?? []);
    if (!p.starter && !subs.has(player)) {
      if (values.minutes_played) throw Error('Unmatched appearance');
      unused.push(player);
      continue;
    }
    const minutes = values.minutes_played ?? null;
    appearances.push({
      league,
      season,
      fixture: match,
      player,
      ...p,
      minutes,
      values,
      advancedMinutes: a?.minutes_played ?? null,
      xt: a?.possession_value ? record(a.possession_value).xt_total : null,
    });
  }
  fixtures.push({
    league,
    season,
    match,
    day: m.date,
    teams,
    score: [m.score_home, m.score_away],
    goals: goals.map((e) => record(e.player).name),
    scoreCheck: goals.length === Number(m.score_home) + Number(m.score_away),
    substitutions: subs.size,
    unused,
    shots: shots.length,
  });
}
const groups = Map.groupBy(appearances, (r) =>
  [r.league, r.season, r.player].join('/'),
);
const samples = Array.from(groups, ([key, rows]) => ({
  key,
  name: rows[0]!.name,
  appearances: rows.length,
  starts: rows.filter((p) => p.starter).length,
  completedPasses: summarize(
    rows.map((r) => ({ ...r, value: r.values.accurate_passes ?? null })),
  ),
}));
console.log({
  appearances: appearances.length,
  players: new Set(appearances.map((p) => p.player)).size,
  missingAdvanced: appearances.filter((p) => p.advancedMinutes === null).length,
  minutesDisagree: appearances.filter(
    (p) => p.advancedMinutes !== null && p.minutes !== p.advancedMinutes,
  ).length,
});
await save(folder + '/report.json', {
  at: new Date().toISOString(),
  fixtures,
  appearances,
  samples,
});
