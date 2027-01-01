import { existsSync, readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { client, fileFor, list, record, id } from '../pitch/client.mts';
import { lookup } from '../performance/cache.mts';
import { targets } from '../pitch/targets.mts';
import { completed } from '../pitch/fixtures.mts';
import { digest } from '../performance/store.mts';
export const root = '.private-data/season';
export const leagues = ['eng-1', 'esp-1', 'ita-1', 'deu-1', 'fra-1'];
export const resources = [
  'players',
  'advanced/players',
  'shots',
  'lineups',
  'events',
];
const season = '2026/2027';
export const cutoff = Date.parse('2027-01-01T07:00:00Z');
export function schedule(i: number, status = 'played') {
  return (
    '/leagues/' +
    targets[i]![1] +
    '/matches?season=2026%2F2027&status=' +
    status
  );
}
export function locate(path: string, dir = root + '/cache') {
  const f = dir + '/' + fileFor(path);
  return existsSync(f) ? f : lookup(path);
}
export function load(path: string, dir?: string) {
  const f = locate(path, dir);
  if (!f) throw Error('Missing resource');
  const r = record(JSON.parse(readFileSync(f, 'utf8')));
  if (r.path !== path || !Number.isFinite(Date.parse(String(r.at))))
    throw Error('Invalid resource');
  return { at: r.at, data: record(r.data) };
}
export function fixtures(i: number, updated = false) {
  const path = schedule(i);
  const d = updated
    ? load(path).data
    : record(JSON.parse(readFileSync(lookup(path)!, 'utf8')).data);
  if (
    record(d.league).id !== targets[i]![1] ||
    record(d.league).season !== season
  )
    throw Error('Wrong competition');
  const all = list(d.matches);
  return all.filter((m) => completed(m, season, updated ? Date.now() : cutoff));
}
export function inspect(path: string, dir?: string) {
  const f = locate(path, dir);
  if (!f) return { path, status: 'missing' };
  try {
    const { at, data } = load(path, dir);
    const [, , match, ...parts] = path.split('/');
    const key = parts.join('/');
    if (key !== 'players' && data.match_id !== match) throw Error();
    if (key === 'lineups') {
      record(data.home);
      record(data.away);
    } else
      list(
        data[
          key === 'shots' ? 'periods' : key === 'events' ? 'events' : 'players'
        ],
      );
    return { path, status: 'cached', at, hash: digest(data) };
  } catch {
    return { path, status: 'invalid' };
  }
}
export function paths(i: number, updated = false) {
  return [
    ...new Set(
      fixtures(i, updated).flatMap((m) =>
        resources.map((k) => '/matches/' + id(m.id, 'm') + '/' + k),
      ),
    ),
  ];
}
export async function batch(paths: string[], budget: number, workspace = root) {
  mkdirSync(workspace + '/cache', { recursive: true, mode: 0o700 });
  let attempts = 0,
    stop = false,
    next = 0;
  const get = client(budget, workspace + '/cache', async (input, init) => {
    const at = Math.max(next, Date.now());
    next = at + 140;
    await sleep(at - Date.now());
    if (stop || attempts >= budget) throw Error('Stopped');
    attempts++;
    const response = await fetch(input, init);
    const left = Number(response.headers.get('x-quota-remaining'));
    if (
      !Number.isInteger(left) ||
      left < 2500 ||
      response.headers.get('x-quota-limit') !== '15000'
    )
      stop = true;
    appendFileSync(
      workspace + '/access.ndjson',
      JSON.stringify({
        at: new Date(),
        path: String(input).split('/v1')[1],
        left,
        status: response.status,
      }) + '\n',
    );
    return response;
  });
  const queue = [...new Set(paths)].slice(0, budget);
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length && !stop) {
        const p = queue.shift()!;
        try {
          await get(p);
        } catch {
          appendFileSync(
            workspace + '/failures.ndjson',
            JSON.stringify({ at: new Date(), path: p }) + '\n',
          );
        }
      }
    }),
  );
  console.log('Attempts', attempts);
  if (stop) throw Error('Review quota');
}
