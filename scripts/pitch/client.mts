import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { createHash } from 'node:crypto';
export type RecordData = Record<string, unknown>;
export function record(x: unknown): RecordData {
  if (!x || typeof x !== 'object' || Array.isArray(x))
    throw Error('Expected record');
  return x as RecordData;
}
export function list(x: unknown) {
  if (!Array.isArray(x)) throw Error('Expected list');
  return x.map(record);
}
export function id(x: unknown, prefix: string) {
  if (
    typeof x !== 'string' ||
    !new RegExp('^' + prefix + '_[a-zA-Z0-9]{6}$').test(x)
  )
    throw Error('Unexpected ID');
  return x;
}
export const folder = '.private-data/pitch';
export const fileFor = (path: string) =>
  createHash('sha256').update(path).digest('hex') + '.json';
export async function save(file: string, data: unknown) {
  await writeFile(file + '.tmp', JSON.stringify(data), { mode: 0o600 });
  await rename(file + '.tmp', file);
}
export function client(
  budget: number,
  dir = folder,
  request = fetch,
  pause: (ms: number) => Promise<void> = wait,
) {
  if (!Number.isSafeInteger(budget) || budget < 0 || budget > 150)
    throw Error('Invalid request budget');
  let remaining = budget;
  return async (path: string) => {
    if (
      !/^\/(leagues|matches|players|teams)\/[a-zA-Z0-9_/?=&%.-]+$/.test(path) ||
      path.includes('..') ||
      path.includes('/live')
    )
      throw Error('Unsupported resource');
    const file = dir + '/' + fileFor(path);
    try {
      const cached = record(JSON.parse(await readFile(file, 'utf8')));
      if (
        cached.path !== path ||
        typeof cached.at !== 'string' ||
        !Number.isFinite(Date.parse(cached.at))
      )
        throw Error('Invalid cache');
      return record(cached.data);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    }
    const key = process.env.PITCH_API_KEY;
    if (!key || !remaining) throw Error('Offline cache miss or no budget');
    await mkdir(dir, { recursive: true, mode: 0o700 });
    for (let attempt = 0; attempt < 3 && remaining > 0; attempt++) {
      await pause(300);
      remaining--;
      const res = await request('https://api.pitchapi.dev/v1' + path, {
        headers: { 'X-API-KEY': key },
        redirect: 'error',
        signal: AbortSignal.timeout(25000),
      }).catch(() => {
        throw Error('Request failed');
      });
      const left = res.headers.get('x-quota-remaining'),
        limit = res.headers.get('x-quota-limit');
      if (left && Number(left) < 50) remaining = 0;
      if (res.status === 429 || res.status >= 500) {
        const delay = Number(res.headers.get('retry-after') ?? 2 ** attempt);
        if (!Number.isFinite(delay) || delay > 45 || delay < 0) break;
        await pause(delay * 1000);
        continue;
      }
      if (!res.ok) throw Error('HTTP ' + res.status);
      const raw = await res.text();
      if (raw.includes(key)) throw Error('Unsafe response');
      const body = record(JSON.parse(raw)).data;
      const data = path.match(/^\/matches\/m_\w+\/players$/)
        ? { players: list(body) }
        : record(body);
      await save(file, {
        path,
        at: new Date().toISOString(),
        limit: Number(limit) || null,
        left: left === null ? null : Number(left),
        data,
      });
      return data;
    }
    throw Error('Request limit or unavailable');
  };
}
