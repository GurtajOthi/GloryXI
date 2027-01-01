// Derive comparable observed starting slots and non-penalty xG without altering either season.
import { createReadStream, createWriteStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { once } from 'node:events';
import { rename } from 'node:fs/promises';
import { root, cache, priorFixtures } from './plan.mts';
import { load, fixtures, leagues } from '../season/manifest.mts';
import { gridRole, lineup } from '../pitch/measure.mts';
import { list, record, type RecordData } from '../pitch/client.mts';
import { readFileSync } from 'node:fs';
import type { Line } from '../season/process.mts';
import { summarize } from '../../src/features/players/performance.ts';
const read = (file: string) =>
  JSON.parse(readFileSync(root + '/' + file + '.json', 'utf8'));
const { key } = read('head'),
  { baseline } = read(key + '/revision');
const dir = root + '/' + key + '/reports/';
const groups = new Map<string, Line[]>();
const file = createWriteStream(dir + 'shot-quality.csv.tmp');
file.write('season,match,provider,attempts,nonPenaltyXg\n');
for (const revision of [baseline, key]) {
  const old = revision === key;
  const matches = new Map(
    leagues
      .flatMap((_, i) => (old ? priorFixtures(i) : fixtures(i)))
      .map((m) => [m.id, m]),
  );
  let last: string | undefined,
    sheet: ReturnType<typeof lineup>,
    shots: RecordData[] = [];
  const excluded = new Set<string>();
  for (const id of read(revision + '/revision').batches) {
    const path = old ? root : '.private-data/season';
    const batch = JSON.parse(
      readFileSync(path + '/batches/' + id + '.json', 'utf8'),
    );
    for (const problem of batch.problems) excluded.add(problem.match);
  }
  for await (const line of createInterface({
    input: createReadStream(
      root + '/' + revision + '/reports/catalogue.ndjson',
    ),
  })) {
    const r: Line = JSON.parse(line);
    if (last !== r.match) {
      last = r.match;
      const get = (suffix: string) =>
        load('/matches/' + r.match + '/' + suffix, old ? cache : undefined)
          .data;
      sheet = lineup(get('lineups'), matches.get(r.match)!);
      shots = list(get('shots').periods)
        .flatMap((p) => list(p.shots))
        .filter((x) => x.event_type !== 'OwnGoal' && x.situation !== 'OwnGoal');
    }
    const spot = sheet!.get(r.pid)!;
    const role = spot.starter ? gridRole(spot.formation, spot.slot) : null;
    if (role && r.id) {
      const group = [r.id, r.season, r.league, r.club, role].join(',');
      const rows = groups.get(group) ?? [];
      rows.push(r);
      groups.set(group, rows);
    }
    const own = shots.filter((x) => record(x.player).id === r.pid);
    const xg =
      !excluded.has(r.match) &&
      own.length > 0 &&
      r.stats.shotXg != null &&
      own.length === r.stats.attempts &&
      own.every(
        (x) =>
          typeof x.situation === 'string' && Number.isFinite(x.expected_goals),
      )
        ? own
            .filter((x) => x.situation !== 'Penalty')
            .reduce((sum, x) => sum + Number(x.expected_goals), 0)
        : '';
    if (
      !file.write(
        [r.season, r.match, r.pid, r.stats.attempts, xg].join(',') + '\n',
      )
    )
      await once(file, 'drain');
  }
}
file.end();
await once(file, 'finish');
await rename(dir + 'shot-quality.csv.tmp', dir + 'shot-quality.csv');
const output = createWriteStream(dir + 'starter-roles.csv');
output.write(
  'id,season,league,club,gridRole,starts,timedMinutes,goals90,passPct,defensiveActions90\n',
);
for (const [group, games] of groups) {
  const rates = ['minutes_played', 'goals', 'passing', 'defensive_actions'].map(
    (k) => {
      const m = summarize(games, k);
      return m.complete
        ? k === 'passing' || k === 'minutes_played'
          ? m.value
          : m.per90
        : null;
    },
  );
  output.write([group, games.length, ...rates].join(',') + '\n');
}
output.end();
await once(output, 'finish');
