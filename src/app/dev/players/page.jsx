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
    let previous;
    try {
      const prior = '.private-data/prior/';
      const { key: history } = JSON.parse(
        await readFile(prior + 'head.json', 'utf8'),
      );
      if (!/^[a-f0-9]{64}$/.test(history)) throw Error('Invalid history');
      const revision = JSON.parse(
        await readFile(prior + history + '/revision.json', 'utf8'),
      );
      if (revision.baseline === key)
        previous = { key: history, ids: Object.keys(revision.index) };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    let normalization;
    try {
      const path = '.private-data/normalization/';
      const head = JSON.parse(await readFile(path + 'head.json', 'utf8'));
      if (!/^[a-f0-9]{64}$/.test(head.key))
        throw Error('Invalid normalization');
      const { pins } = JSON.parse(
        await readFile(path + head.key + '/manifest.json', 'utf8'),
      );
      if (pins.current === key && pins.previous === previous?.key)
        normalization = head.key;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    return (
      <Explorer
        normalization={normalization}
        reports={reports}
        index={index}
        revision={key}
        previous={previous}
      />
    );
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
