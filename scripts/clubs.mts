import { PGlite } from '@electric-sql/pglite';
import { mkdir } from 'node:fs/promises';
import { importClubs, migrate } from '../src/server/data/importClubs.ts';
import { verifyFixtures } from '../src/server/data/openfootball.ts';
const args = process.argv.slice(2);
if (args.some((a) => !['--dry-run', '--fetch'].includes(a)))
  throw Error('Expected --fetch or --dry-run');
const dry = args.includes('--dry-run');
if (args.includes('--fetch')) await verifyFixtures();
if (!dry) await mkdir('.private-data', { recursive: true });
const db = new PGlite(dry ? undefined : '.private-data/club-db');
try {
  await migrate(db);
  console.log(dry ? 'Dry run' : 'Committed', await importClubs(db));
} finally {
  await db.close();
}
