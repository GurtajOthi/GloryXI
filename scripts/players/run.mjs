import { PGlite } from '@electric-sql/pglite';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { pilots } from '../../src/features/players/model.ts';
import { findClub } from '../../src/data/clubs/catalogue.ts';
import { competitions } from '../../src/data/clubs/leagues.ts';
import { acquire, supplement } from './wikipedia.mjs';
import { reconcile, fingerprint, official } from './reconcile.mts';
import { stage, prepare } from './store.mts';
import { parseArgs } from 'node:util';
const { values: v } = parseArgs({
  options: Object.fromEntries(
    ['pilot', 'fetch', 'refresh', 'validate', 'dry-run', 'club', 'league'].map(
      (k) => [
        k,
        { type: ['club', 'league'].includes(k) ? 'string' : 'boolean' },
      ],
    ),
  ),
});
const folder = '.private-data/pilot';
const codes = pilots.filter(
  (c) =>
    (v.club === undefined || c === v.club.toUpperCase()) &&
    (v.league === undefined ||
      competitions.find((l) => l.id === findClub(c).leagueId).code ===
        v.league.toUpperCase()),
);
if (!codes.length) throw Error('No matching pilot club');
const dry = v['dry-run'] || v.validate;
await mkdir(folder, { recursive: true });
if (v.fetch || v.refresh) {
  await acquire(codes, v.refresh);
  await supplement(codes, v.refresh);
}
async function json(file, optional = false) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT' && optional) return;
    if (e.code === 'ENOENT')
      throw Error(
        'Missing ' + file + '. Use --fetch to acquire the open inputs.',
      );
    throw e;
  }
}
const items = [];
for (const code of codes) {
  const path = folder + '/' + code;
  const batch = await json(path + '.json'),
    wd = await json(path + '.wd.json'),
    review = await json(path + '.review.json', true);
  if (batch.code !== code) throw Error('Wrong batch');
  const hash = fingerprint([batch, wd]);
  if (!review || review.fingerprint !== hash) {
    await writeFile(
      path + '.pending.json',
      JSON.stringify(
        {
          fingerprint: hash,
          date: null,
          official: official[code],
          listed: null,
          extra: [],
          exceptions: {},
          identities: {},
          corrections: {},
        },
        null,
        2,
      ),
    );
    console.log(code, 'New evidence. Manual comparison required.');
  }
  const report = reconcile(
    batch,
    wd,
    review?.fingerprint === hash ? review : undefined,
  );
  const { players, ...summary } = report;
  console.log({
    ...summary,
    unique: players.filter((p) => p.external || p.id.startsWith('local-'))
      .length,
    matched: players.filter((p) => p.member).length,
    roleChecks: players.filter((p) => p.ready).length,
    review: players.filter((p) => !p.ready).length,
    secondary: players.filter((p) => p.ready && p.secondary.length).length,
    noNumber: players.filter((p) => !p.number).length,
    noNation: players.filter((p) => !p.nations.length).length,
  });
  items.push({ report, evidence: { batch, wd, review } });
}
const db = new PGlite(dry ? undefined : '.private-data/club-db');
try {
  await prepare(db);
  await stage(db, items);
  const result = await db.query(
    'select report from pilot_heads join pilot_batches on batch_id=id order by pilot_heads.club_id',
  );
  if (!dry) {
    const file = folder + '/explorer.json';
    await writeFile(
      file + '.tmp',
      JSON.stringify(
        result.rows.map((r) => r.report),
        null,
        2,
      ),
    );
    await rename(file + '.tmp', file);
  }
  console.log(
    dry ? 'Validated in disposable memory' : 'Local candidates committed',
    codes.join(', '),
    '· gameplay publication blocked',
  );
} finally {
  await db.close();
}
