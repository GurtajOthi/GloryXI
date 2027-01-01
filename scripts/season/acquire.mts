import {
  root,
  paths,
  inspect,
  batch,
  schedule,
  leagues,
  fixtures,
  load,
} from './manifest.mts';
import { save, list } from '../pitch/client.mts';
import { existsSync } from 'node:fs';
const budget = Number(process.env.PITCH_BUDGET ?? 0);
const league = process.argv[2];
if (league === 'schedules') {
  await batch(
    leagues.flatMap((_, i) => [schedule(i), schedule(i, 'upcoming')]),
    budget,
  );
  for (const [i, l] of leagues.entries()) {
    const base = fixtures(i),
      now = fixtures(i, true),
      up = list(load(schedule(i, 'upcoming')).data.matches);
    const delta = now.filter(
      (m) =>
        !base.some(
          (b) =>
            b.id === m.id &&
            b.score_home === m.score_home &&
            b.score_away === m.score_away &&
            b.time_utc === m.time_utc,
        ),
    );
    console.log(l, base.length, now.length, up.length, 'changed', delta.length);
    await save(root + '/' + l + '-delta.json', delta);
  }
} else {
  for (const [i, l] of leagues.entries()) {
    if (league && league !== l) continue;
    const items = paths(i, process.argv.includes('--updated'));
    const rows = items.map((path) => inspect(path)),
      missing = rows.filter((r) => r.status === 'missing');
    console.log(
      l,
      items.length / 5,
      'missing',
      missing.length,
      'invalid',
      rows.filter((r) => r.status === 'invalid').length,
    );
    const file = root + '/' + l + '-initial.json';
    if (!existsSync(file)) await save(file, rows);
    if (league && budget)
      await batch(
        missing.map((r) => r.path),
        budget,
      );
    await save(
      root + '/' + l + '-manifest.json',
      items.map((path) => inspect(path)),
    );
  }
}
