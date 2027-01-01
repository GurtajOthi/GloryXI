import { readFile } from 'node:fs/promises';
import Explorer from '@/features/players/Explorer';

export const dynamic = 'force-dynamic';
export default async function Page() {
  let reports = [];
  for (const dir of ['modern', 'pilot']) {
    try {
      reports = JSON.parse(
        await readFile('.private-data/' + dir + '/explorer.json', 'utf8'),
      );
      break;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  try {
    const root = '.private-data/season/';
    const { key } = JSON.parse(await readFile(root + 'head.json', 'utf8'));
    if (!/^[a-f0-9]{64}$/.test(key)) throw Error('Invalid revision');
    const { index } = JSON.parse(
      await readFile(root + key + '/revision.json', 'utf8'),
    );
    return <Explorer reports={reports} index={index} revision={key} />;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  let profiles = {};
  try {
    profiles = JSON.parse(
      await readFile('.private-data/performance/explorer.json', 'utf8'),
    ).profiles;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return <Explorer reports={reports} profiles={profiles} />;
}
