import { PGlite } from '@electric-sql/pglite';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { save } from '../pitch/client.mts';
import { root } from './cache.mts';
import { build } from './build.mts';
import { digest, stage, type Data } from './store.mts';
const start = performance.now();
const args = process.argv.slice(2);
const arg = (key: string) => {
  const i = args.indexOf('--' + key);
  if (i === -1) return;
  if (!args[i + 1] || args[i + 1]!.startsWith('--'))
    throw Error('Missing argument');
  return args[i + 1];
};
const rollback = arg('rollback');
if (rollback && !/^[a-f0-9]{64}$/.test(rollback))
  throw Error('Invalid snapshot');
const data: Data = rollback
  ? JSON.parse(readFileSync(root + '/' + rollback + '/snapshot.json', 'utf8'))
  : build();
const key = digest(data);
if (rollback && rollback !== key) throw Error('Invalid archive');
const rows = data.rows.filter(
  (r) =>
    (!arg('player') || r.id === arg('player')) &&
    (!arg('club') || r.club === arg('club')) &&
    (!arg('league') || r.league === arg('league')),
);
console.log(
  'Matches',
  new Set(rows.map((r) => r.match)).size,
  'appearances',
  rows.length,
  'players',
  new Set(rows.map((r) => r.id)).size,
  'issues',
  data.issues.length,
  'parse + aggregate ms',
  Math.round(performance.now() - start),
);
if (arg('player') || arg('club') || arg('league')) {
  if (!rows.length) throw Error('No rows');
  if (args.includes('--dry-run')) process.exit(0);
  await save(root + '/selection.json', rows);
} else {
  const dir = root + '/' + key,
    file = dir + '/snapshot.json';
  const db = new PGlite(root + '/db');
  try {
    if (
      existsSync(file) &&
      digest(JSON.parse(readFileSync(file, 'utf8'))) !== key
    )
      throw Error('Archive mismatch');
    if (args.includes('--validate')) {
      if (
        !existsSync(file) ||
        !(
          await db.query(
            'SELECT digest FROM performance_snapshot WHERE digest=$1',
            [key],
          )
        ).rows.length
      )
        throw Error('Missing checkpoint');
      await stage(db, data, true);
      if (JSON.parse(readFileSync(root + '/explorer.json', 'utf8')).key !== key)
        throw Error('Explorer revision mismatch');
    } else {
      const dry = args.includes('--dry-run');
      await stage(db, data, dry);
      if (!dry) {
        mkdirSync(dir, { recursive: true });
        if (!existsSync(file)) await save(file, data);
        const profiles: Record<string, unknown[]> = {};
        for (const {
          match,
          fixture,
          season,
          league,
          club,
          starter,
          stats,
          id,
          date,
        } of rows) {
          if (season !== '2026/2027') continue;
          (profiles[id] ??= []).push({
            match,
            fixture,
            season,
            league,
            club,
            starter,
            date,
            stats: Object.fromEntries(
              Object.entries(stats).filter(
                ([k]) =>
                  !k.includes('fantasy') && !k.includes('physical_metrics'),
              ),
            ),
          });
        }
        await save(root + '/explorer.json', { key, profiles });
      }
    }
  } finally {
    await db.close();
  }
  console.log(key, 'total ms', Math.round(performance.now() - start));
}
