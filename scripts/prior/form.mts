// One player at a time. Never bundle a whole season for an explorer request.
import {
  readFileSync,
  existsSync,
  renameSync,
  createWriteStream,
  mkdirSync,
} from 'node:fs';
import { once } from 'node:events';
import { root } from './plan.mts';
import {
  evidence,
  selectWindow,
  windows,
  observedDay,
  type WindowKey,
} from '../../src/features/players/form.ts';
import type { Game } from '../../src/features/players/performance.ts';
import { pin } from '../season/process.mts';
const read = (path: string) =>
  JSON.parse(readFileSync(root + '/' + path + '.json', 'utf8'));
const { key } = read('head');
const { baseline, index } = read(key + '/revision');
const current = read(baseline + '/revision').index;
const ids = new Set([
  ...Object.keys(index),
  ...Object.keys(read(baseline + '/revision').index),
]);
const asOf = process.argv[2] ?? observedDay;
if (asOf > observedDay || !/^\d{4}-\d\d-\d\d$/.test(asOf))
  throw Error('Unsupported observation');
const directory = root + '/' + key + '/reports';
mkdirSync(directory, { recursive: true });
const dest = directory + '/form-' + asOf + '.ndjson';
const file = createWriteStream(dest + '.' + process.pid, { mode: 0o600 });
for (const id of ids) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid ID');
  const games: Game[] = [baseline, key].flatMap((k) => {
    const path = k + '/profiles/' + id;
    if (!existsSync(root + '/' + path + '.json')) {
      if ((k === key ? index : current)[id]) throw Error('Missing evidence');
      return [];
    }
    return read(path);
  });
  for (const w of Object.keys(windows) as WindowKey[]) {
    const rows = selectWindow(games, w, asOf);
    const line = {
      pin,
      baseline,
      key,
      id,
      asOf,
      window: w,
      fixtures: rows.map((g) => g.match),
      ...evidence(rows),
    };
    if (!file.write(JSON.stringify(line) + '\n')) await once(file, 'drain');
  }
}
file.end();
await once(file, 'finish');
renameSync(dest + '.' + process.pid, dest);
console.log(ids.size, 'players', asOf);
