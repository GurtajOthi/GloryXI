import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { folder, id, list, record, client } from './client.mts';
import { linkReviewed } from './link.mts';
import { findClub } from '../../src/data/clubs/catalogue.ts';
import { targets } from './targets.mts';
const get = client(0);
const links = list(JSON.parse(await readFile(folder + '/links.json', 'utf8')));
const report = record(
  JSON.parse(await readFile(folder + '/report.json', 'utf8')),
);
for (const link of links) {
  const match = id(link.fixture, 'm');
  const l = await get('/matches/' + match + '/lineups');
  const team = targets.find(([code]) => findClub(code)?.id === link.club)?.[2];
  const side = ['home', 'away'].find((k) => record(l[k + '_team']).id === team);
  if (
    !side ||
    !team ||
    !list(report.appearances).some(
      (p) =>
        p.player === link.external &&
        p.fixture === match &&
        p.team === team &&
        p.season === '2026/2027',
    )
  )
    throw Error('Missing team evidence');
  const block = record(l[side]);
  if (
    ![...list(block.starters), ...list(block.subs)].some(
      (p) =>
        p.player_id === link.external && Number(p.shirt_number) === link.shirt,
    )
  )
    throw Error('Missing shirt evidence');
}
const db = new PGlite('.private-data/club-db');
try {
  await linkReviewed(db, links, String(report.at));
  console.log('Reviewed local links', links.length);
} finally {
  await db.close();
}
