import { existsSync } from 'node:fs';
import { root, cache, paths } from './plan.mts';
import { batch, inspect, leagues } from '../season/manifest.mts';
import { save } from '../pitch/client.mts';
const league = process.argv[2],
  budget = Number(process.env.PITCH_BUDGET ?? 0);
if (league && !leagues.includes(league)) throw Error('Unknown league');
for (const [i, l] of leagues.entries()) {
  if (league && league !== l) continue;
  const items = paths(i),
    scan = () => items.map((p) => inspect(p, cache));
  const before = scan(),
    missing = before.filter((x) => x.status === 'missing').map((x) => x.path);
  const file = root + '/' + l + '-initial.json';
  if (!existsSync(file)) await save(file, before);
  console.log(
    l,
    items.length / 5,
    missing.length,
    'missing',
    before.filter((x) => x.status === 'invalid').length,
    'invalid',
  );
  if (league && budget && missing.length) await batch(missing, budget, root);
  const after = budget ? scan() : before;
  await save(root + '/' + l + '-manifest.json', after);
  console.log('Outstanding', after.filter((x) => x.status !== 'cached').length);
}
