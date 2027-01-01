import { catalogue, relegated } from '../../src/data/clubs/catalogue.ts';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createReadStream } from 'node:fs';
import { list, save } from '../pitch/client.mts';
import { processLeague, pin } from '../season/process.mts';
import { leagues } from '../season/manifest.mts';
import { root, cache, priorFixtures, historicalClub, season } from './plan.mts';
import { resolver } from './identity.mts';
import { digest } from '../performance/store.mts';
const baseline =
  '616eb42b00113ac7e9ac351abbaa00d303ec1d1f3888dd7814604be118e21dbe';
const people = list(
  JSON.parse(readFileSync(root + '/' + pin + '/catalogue.json', 'utf8')),
).flatMap((c) => list(c.players));
const current = [];
for await (const line of createInterface({
  input: createReadStream(root + '/' + baseline + '/reports/catalogue.ndjson'),
})) {
  const { pid, id, name } = JSON.parse(line);
  current.push({ pid, id, name });
}
if (
  current.length !== 23924 ||
  new Set(current.map((r) => r.pid)).size !== 2368
)
  throw Error('Baseline mismatch');
const { index, identify } = resolver(people, current);
const reviews = existsSync(root + '/aliases.json')
  ? list(JSON.parse(readFileSync(root + '/aliases.json', 'utf8')))
  : [];
const selected = process.argv[2];
if (selected && !leagues.includes(selected)) throw Error('Unknown league');
for (const [i, l] of leagues.entries()) {
  if (selected && selected !== l) continue;
  const matches = priorFixtures(i);
  const aliases = reviews.filter(
    (a) =>
      relegated.some((c) => c.id === a.club && c.leagueId === l) ||
      catalogue.some((c) => c.id === a.club && c.leagueId === l),
  );
  for (const a of aliases)
    if (
      !a.id ||
      !a.checked ||
      !String(a.url).startsWith('https://') ||
      index.get(String(a.pid))?.id !== a.id
    )
      throw Error('Unsafe alias');
  const result = processLeague(i, {
    matches,
    season,
    directory: cache,
    club: historicalClub,
    identify: (pid, name, club) =>
      identify(pid, name) ??
      (aliases.some((a) => a.pid === pid && a.name === name && a.club === club)
        ? index.get(pid)
        : undefined),
  });
  const ids = new Set();
  for (const r of result.rows) {
    if (!r.id && index.has(r.pid)) {
      r.state = 'identity conflict';
      r.flags.push('name mismatch');
    }
    if (r.id) {
      const key = r.match + r.id;
      if (ids.has(key)) throw Error('Duplicate canonical appearance');
      ids.add(key);
    }
  }
  const payload = {
    ...result,
    ...(aliases.length ? { aliases } : {}),
    baseline,
    pin,
    schedule: digest(matches),
  };
  const key = digest(payload),
    dir = root + '/batches',
    file = dir + '/' + key + '.json';
  mkdirSync(dir, { recursive: true });
  if (!existsSync(file)) await save(file, payload);
  if (digest(JSON.parse(readFileSync(file, 'utf8'))) !== key)
    throw Error('Damaged batch');
  const info = {
    key,
    league: l,
    fixtures: matches.length,
    resources: result.sources.length,
    apps: result.rows.length,
    linked: ids.size,
    unused: result.unused.length,
    shotHolds: result.problems.length,
    advanced: result.rows.filter((r) => r.stats['adv.actions'] != null).length,
  };
  await save(root + '/' + l + '.json', info);
  console.log(info);
}
