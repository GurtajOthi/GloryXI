import { readFile } from 'node:fs/promises';
import Explorer from '@/features/players/Explorer';

export const dynamic = 'force-dynamic';
export default async function Page() {
  let reports = [];
  try {
    reports = JSON.parse(
      await readFile('.private-data/pilot/explorer.json', 'utf8'),
    );
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return <Explorer reports={reports} />;
}
