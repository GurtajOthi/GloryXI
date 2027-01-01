import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  mkdirSync,
  createWriteStream,
} from 'node:fs';
import { once } from 'node:events';
import {
  root as current,
  leagues,
  fixtures,
  load,
} from '../season/manifest.mts';
import {
  root as previous,
  cache,
  priorFixtures,
  historicalClub,
} from '../prior/plan.mts';
import { findClub } from '../../src/data/clubs/catalogue.ts';
import { digest } from '../performance/store.mts';
import { pin, type Line } from '../season/process.mts';
import { gridRole, lineup } from '../pitch/measure.mts';
import { record } from '../pitch/client.mts';
const root = '.private-data/normalization';
const read = (p: string) => JSON.parse(readFileSync(p + '.json', 'utf8'));
const pins = {
  roster: pin,
  current: '616eb42b00113ac7e9ac351abbaa00d303ec1d1f3888dd7814604be118e21dbe',
  previous: '501ce42273a9587212b81c39c39f2a9dd2ef925136105f63d0dfc2c9fe3aa80d',
};
const roster = read('.private-data/modern/checkpoints/' + pin + '/catalogue');
if (
  read('.private-data/modern/latest').id !== pin ||
  [current, previous].some(
    (d) => digest(read(d + '/' + pin + '/catalogue')) !== digest(roster),
  )
)
  throw Error('Roster drift');
const dst = root + '/sources',
  temp = root + '/stage-' + process.pid;
mkdirSync(temp, { recursive: true, mode: 0o700 });
writeFileSync(temp + '/roster.json', JSON.stringify(roster));
for (const old of [true, false]) {
  const d = old ? previous : current,
    key = old ? pins.previous : pins.current;
  const revision = read(d + '/' + key + '/revision');
  if (
    read(d + '/head').key !== key ||
    revision.key !== key ||
    revision.pin !== pin ||
    revision.batches.length !== 5
  )
    throw Error('Unexpected revision');
  const file = createWriteStream(temp + '/' + key + '.ndjson', { mode: 0o600 });
  for (const [i, l] of leagues.entries()) {
    const hash = revision.batches[i],
      b = read(d + '/batches/' + hash);
    if (digest(b) !== hash || b.league !== l)
      throw Error('Invalid league checkpoint');
    const matches = old ? priorFixtures(i) : fixtures(i);
    const rows = Map.groupBy(b.rows as Line[], (r) => r.match);
    if (matches.length !== rows.size) throw Error('Fixture drift');
    for (const m of matches) {
      const team = (side: string) => {
        const t = record(m[side + '_team']),
          name = String(t.name);
        return {
          pid: t.id,
          club: (old
            ? historicalClub(name)
            : findClub(name === 'Deportivo A Coruña' ? 'DEP' : name)
          )?.id,
        };
      };
      const home = team('home'),
        away = team('away');
      const sheet = lineup(
        load('/matches/' + m.id + '/lineups', old ? cache : undefined).data,
        m,
      );
      for (const r of rows.get(String(m.id))!) {
        const spot = sheet.get(r.pid),
          host = r.team === home.pid;
        if (
          !spot ||
          spot.team !== r.team ||
          r.club !== (host ? home : away).club ||
          r.date !== m.date ||
          r.league !== l ||
          r.starter !== spot.starter
        )
          throw Error('Observation drift');
        const grid = spot.starter ? gridRole(spot.formation, spot.slot) : null;
        if (
          !file.write(
            JSON.stringify({
              ...r,
              host,
              grid,
              opponent: (host ? away : home).club,
            }) + '\n',
          )
        )
          await once(file, 'drain');
      }
    }
  }
  file.end();
  await once(file, 'finish');
}
writeFileSync(temp + '/pins.json', JSON.stringify(pins));
if (existsSync(dst))
  throw Error('Existing checkpoint preserved. Compare ' + temp);
renameSync(temp, dst);
