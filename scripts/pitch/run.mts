import { statLine, statRows, lineup } from './measure.mts';
import { completed } from './fixtures.mts';
import { client, folder, id, list, record, save } from './client.mts';
const targets = [
  ['ARS', 'l_4WFCIZ', 't_1gkhxH'],
  ['BAR', 'l_0ErfuF', 't_32jSEF'],
  ['UDI', 'l_0ALvwF', 't_2ur07g'],
  ['BVB', 'l_1Isor4', 't_386iz1'],
  ['LMS', 'l_3FJFUl', 't_0GDAiO'],
] as const;
const get = client(Number(process.env.PITCH_BUDGET ?? 0));
const index: { club: string; league: string; season: string; match: string }[] =
  [];
for (const [club, league, team] of targets) {
  for (const season of ['2026/2027', '2025/2026']) {
    const data = await get(
      '/leagues/' +
        league +
        '/matches?season=' +
        encodeURIComponent(season) +
        '&status=played',
    );
    const ref = record(data.league);
    if (ref.id !== league || ref.season !== season)
      throw Error('Wrong competition');
    const candidates = list(data.matches)
      .filter((m) => completed(m, season))
      .sort((a, b) => String(b.time_utc).localeCompare(String(a.time_utc)));
    const pilot = candidates.filter((m) =>
      [m.home_team, m.away_team].some((t) => record(t).id === team),
    );
    console.log(club, season, candidates.length, pilot.length);
    const current = season === '2026/2027';
    const sample = (current || pilot.length ? pilot : candidates).slice(
      0,
      current ? 3 : 1,
    );
    if (sample.length !== (current ? 3 : 1)) throw Error('Incomplete pilot');
    if (current && process.argv.includes('--positions')) {
      const teamData = await get('/teams/' + team);
      if (teamData.id !== team) throw Error('Wrong team');
      for (const [n, m] of pilot.slice(0, 6).entries()) {
        const match = id(m.id, 'm');
        const l = await get('/matches/' + match + '/lineups');
        if (l.match_id !== match) throw Error('Wrong lineup');
        if (n === 0) {
          const side = record(
            l[record(m.home_team).id === team ? 'home' : 'away'],
          );
          const pid = id(list(side.starters)[0]?.player_id, 'p');
          const player = await get('/players/' + pid);
          if (player.id !== pid) throw Error('Wrong player');
        }
        if (n >= 3) {
          lineup(l, m);
          statRows(await get('/matches/' + match + '/players'), [
            id(record(m.home_team).id, 't'),
            id(record(m.away_team).id, 't'),
          ]);
        }
      }
    }
    for (const m of sample) {
      const match = id(m.id, 'm');
      if (index.some((x) => x.match === match))
        throw Error('Duplicate fixture');
      index.push({ club, league, season, match });
      for (const suffix of [
        'lineups',
        'players',
        'events',
        'advanced/players',
        'shots',
      ]) {
        const detail = await get('/matches/' + match + '/' + suffix);
        if (suffix === 'lineups') lineup(detail, m);
        if (suffix === 'players' || suffix === 'advanced/players') {
          const rows = statRows(detail, [
            id(record(m.home_team).id, 't'),
            id(record(m.away_team).id, 't'),
          ]);
          if (!rows.size) throw Error('No player stats');
          if (suffix === 'players')
            for (const r of rows.values()) statLine(r.stats);
        }
        if (suffix === 'events') list(detail.events);
        if (suffix === 'shots') list(detail.periods);
        if (suffix !== 'players' && detail.match_id !== match)
          throw Error('Mismatched match ' + suffix);
      }
    }
  }
}
if (!process.argv.includes('--dry-run'))
  await save(folder + '/sample.json', index);
