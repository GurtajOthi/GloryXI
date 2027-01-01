import { PGlite } from '@electric-sql/pglite';
import { root } from '../squads/build.mts';
import { baseline, reproduce } from './baseline.mts';
const db = new PGlite(root + 'db');
try {
  await reproduce(db);
  console.log('Baseline verified', baseline);
} finally {
  await db.close();
}
