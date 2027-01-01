import { existsSync, readFileSync } from 'node:fs';
import { client, fileFor, folder, id } from '../pitch/client.mts';
export const root = '.private-data/performance';
export const cache = root + '/cache';
export function lookup(path: string) {
  return [cache, '.private-data/modern/pitch', folder]
    .map((dir) => dir + '/' + fileFor(path))
    .find((f) => existsSync(f));
}
export function read(path: string) {
  const file = lookup(path);
  if (!file) throw Error('Missing ' + path);
  const row = JSON.parse(readFileSync(file, 'utf8'));
  if (row.path !== path || !Number.isFinite(Date.parse(row.at)))
    throw Error('Cache mismatch');
  return row;
}
export function pathFor(match: string, key: string) {
  return '/matches/' + id(match, 'm') + '/' + key;
}
export const plan = () =>
  JSON.parse(readFileSync(root + '/exposure.json', 'utf8')) as {
    pin: string;
    matches: string[];
    players: Record<
      string,
      {
        id: string;
        name: string;
        role: string;
        club: string;
        code: string;
        pitch: string;
      }
    >;
  };
export async function acquire(key: string, budget: number) {
  if (
    !['players', 'advanced/players', 'shots', 'events', 'lineups'].includes(key)
  )
    throw Error('Unknown resource');
  const get = client(budget, cache);
  const missing = [...new Set(plan().matches)]
    .map((m) => pathFor(m, key))
    .filter((p) => !lookup(p));
  let n = 0;
  for (const p of missing.slice(0, budget)) {
    await get(p);
    const { left, limit } = read(p);
    if (!Number.isInteger(left) || limit !== 15000 || left < 2000)
      throw Error('Check quota');
    if (++n % 25 === 0) console.log(key, n, left);
  }
  console.log(key, n, 'fetched', missing.length - n, 'pending');
}
