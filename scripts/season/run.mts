import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { save } from '../pitch/client.mts';
import { digest, stage } from '../performance/store.mts';
import { pin, type processLeague, type Line } from './process.mts';
import { root as seasonRoot, leagues, cutoff, load } from './manifest.mts';
import { calculate } from './rules.mts';
import {
  root as previousRoot,
  season as previousSeason,
  priorFixtures,
  cache,
} from '../prior/plan.mts';
const previous = process.argv.includes('--previous');
const root = previous ? previousRoot : seasonRoot;
const season = previous ? previousSeason : '2026/2027';
const start = performance.now();
const read = (f: string) =>
  JSON.parse(readFileSync(root + '/' + f + '.json', 'utf8'));
function option(k: string) {
  const i = process.argv.indexOf('--' + k);
  if (i < 0) return;
  const arg = process.argv[i + 1];
  if (!arg || arg.startsWith('--')) throw Error('Missing ' + k);
  return arg;
}
const rollback = option('rollback');
if (rollback && !/^[a-f0-9]{64}$/.test(rollback)) throw Error('Bad revision');
const batches: string[] = rollback
  ? read(rollback + '/revision').batches
  : leagues.map((l) => read(l).key);
let baseline: string | undefined;
const rows: Line[] = [];
const unlinked: Line[] = [];
for (const [i, b] of batches.entries()) {
  const batch: ReturnType<typeof processLeague> = read('batches/' + b);
  if (previous) {
    if (
      !('baseline' in batch) ||
      typeof batch.baseline !== 'string' ||
      (baseline && baseline !== batch.baseline)
    )
      throw Error('Mixed current snapshots');
    baseline = batch.baseline;
  }
  if (batch.league !== leagues[i] || digest(batch) !== b)
    throw Error('Bad checkpoint');
  if (
    previous &&
    !rollback &&
    (!('schedule' in batch) || batch.schedule !== digest(priorFixtures(i)))
  )
    throw Error('Schedule changed');
  if (batch.rows.some((r) => r.season !== season || r.league !== batch.league))
    throw Error('Scope mismatch');
  if (!rollback)
    for (const s of batch.sources)
      if (
        digest(load(String(s.path), previous ? cache : undefined).data) !==
        s.hash
      )
        throw Error('Resource changed ' + s.path);
  for (const r of batch.rows) (r.id ? rows : unlinked).push(r);
}
if (
  batches.length !== 5 ||
  new Set(rows.map((r) => r.match + r.id)).size !== rows.length ||
  new Set((previous ? rows.concat(unlinked) : rows).map((r) => r.club)).size !==
    96
)
  throw Error('Invalid season');
const selection = rows.filter(
  (r) =>
    (!option('player') || option('player') === r.id) &&
    (!option('league') || option('league') === r.league) &&
    (!option('club') || option('club') === r.club),
);
if (selection.length !== rows.length) {
  if (!selection.length) throw Error('Empty filter');
  if (!process.argv.includes('--dry-run'))
    await save(root + '/selection.json', selection);
  console.log(selection.length, 'selected appearances');
  process.exit(0);
}
const byPlayer = Map.groupBy(rows, (r) => r.id!);
const sums = [];
for (const [player, games] of byPlayer) {
  for (const [league, lines] of Map.groupBy(games, (g) => g.league))
    sums.push({ id: player, season, league, ...calculate(lines) });
}
const data = {
  pin,
  version: previous ? 'historical-1' : 'season-1',
  observed: new Date(cutoff).toISOString(),
  batches,
  rows,
  ...(previous ? { held: unlinked } : {}),
  sums,
};
const key = digest(data);
if (rollback && key !== rollback) throw Error('Rollback revision mismatch');
console.log(
  'Rebuilt',
  key,
  rows.length,
  unlinked.length,
  byPlayer.size,
  sums.length,
  Math.round(performance.now() - start),
  'ms',
);
const dry = process.argv.includes('--dry-run'),
  validate = process.argv.includes('--validate');
const db = new PGlite(root + '/db');
try {
  if (validate && read('head').key !== key) throw Error('Pointer mismatch');
  if (
    validate &&
    !(
      await db.query(
        'SELECT digest FROM performance_snapshot WHERE digest=$1',
        [key],
      )
    ).rows.length
  )
    throw Error('Missing stored revision');
  await stage(db, data, dry || validate);
  if (!dry || validate) {
    if (!validate) {
      await db.exec(
        readFileSync('db/migrations/006_season_indexes.sql', 'utf8'),
      );
    }
    if (previous && !validate)
      await db.exec(readFileSync('db/migrations/007_history.sql', 'utf8'));
    const path = root + '/' + key;
    if (!validate) mkdirSync(path + '/profiles', { recursive: true });
    const index: Record<string, unknown> = {};
    for (const [id, lines] of byPlayer) {
      if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error('Invalid canonical ID');
      const minutes = lines.every((r) => r.stats.minutes_played != null)
        ? lines.reduce((n, r) => n + r.stats.minutes_played!, 0)
        : null;
      const view = lines.map(
        ({
          match,
          fixture,
          season,
          league,
          club,
          starter,
          date,
          stats,
          flags,
          source,
        }) => ({
          match,
          fixture,
          season,
          league,
          club,
          starter,
          date,
          flags,
          source,
          stats: Object.fromEntries(
            Object.entries(stats).filter(
              ([k]) => !k.match(/fantasy|physical_metrics|rating/),
            ),
          ),
        }),
      );
      const file = path + '/profiles/' + id + '.json';
      if (!validate && !existsSync(file)) await save(file, view);
      if (digest(JSON.parse(readFileSync(file, 'utf8'))) !== digest(view))
        throw Error('Invalid profile');
      index[id] = {
        apps: lines.length,
        minutes,
        complete:
          minutes !== null &&
          lines.every(
            (r) =>
              r.stats['adv.actions'] != null &&
              r.stats.accurate_passes != null &&
              !r.flags.includes('shot count conflict'),
          ),
      };
    }
    const revision = {
      ...(previous ? { baseline } : {}),
      key,
      batches,
      pin,
      index,
      observed: data.observed,
    };
    if (validate) {
      if (digest(read(key + '/revision')) !== digest(revision))
        throw Error('Revision mismatch');
    } else {
      await save(path + '/revision.json', revision);
      await save(root + '/head.json', { key });
    }
  }
} finally {
  await db.close();
}
console.log('Total ms', Math.round(performance.now() - start));
