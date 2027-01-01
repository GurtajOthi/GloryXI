import { existsSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { parseArgs } from 'node:util';
import { equal } from 'node:assert/strict';
import { read, root } from '../squads/build.mts';
import { commit, state } from '../squads/store.mts';
import { save } from '../pitch/client.mts';
import { baseline, reproduce } from './baseline.mts';
import {
  dir,
  memberships,
  validateInputs,
  providerAudit,
  type Candidates,
  type Decision,
} from './evidence.mts';
import { evaluate } from './positions.mts';
const { values: v } = parseArgs({
  options: { stage: { type: 'boolean' }, 'dry-run': { type: 'boolean' } },
});
if (v.stage && v['dry-run']) throw Error('Select one operation');
const db = new PGlite(root + 'db');
try {
  const { a, games } = await reproduce(db);
  console.log('Baseline verified', baseline);
  if (v.stage || v['dry-run']) {
    const decisions = read<Record<string, Decision>>(dir + 'decisions.json');
    validateInputs(a, decisions, (file) => existsSync(dir + file));
    const { clubs, queue } = memberships(
      a,
      games,
      decisions,
      read<Candidates>(dir + 'candidates.json'),
    );
    const positions = evaluate(clubs, decisions);
    const previous = await state(db);
    if (
      !previous ||
      (previous.id !== baseline &&
        !previous.data.every((c) => c.players.every((p) => p.roleTier)))
    )
      throw Error(
        'Unexpected head. Preserve intervening changes before staging.',
      );
    const players = clubs.flatMap((s) => s.players);
    const ids = players.filter((p) => p.identity).map((p) => p.id);
    for (const p of a.flatMap((s) => s.players).filter((p) => p.identity))
      if (!ids.includes(p.id)) throw Error('Lost permanent identity');
    equal(queue.length, 239);
    equal(
      new Set(clubs.flatMap((s) => s.players.map((p) => s.code + '|' + p.name)))
        .size,
      players.length,
      'Same-club namesakes require ID-specific decisions',
    );
    const snap = await commit(db, clubs, undefined, !v.stage);
    const mappings = providerAudit(a, snap.data, games);
    const people = snap.data.flatMap((s) => s.players);
    console.log(
      snap.id,
      people.filter((p) => p.member).length,
      people.filter((p) => p.ready).length,
    );
    if (v.stage) {
      const path = root + 'checkpoints/' + snap.id + '/';
      const { mkdir } = await import('node:fs/promises');
      await mkdir(path, { recursive: true, mode: 0o700 });
      const byName = new Map(
        snap.data.flatMap((s) =>
          s.players.map((p) => [s.code + '|' + p.name, p.id] as const),
        ),
      );
      await save(path + 'decisions.json', decisions);
      await save(
        path + 'membership.json',
        queue.map((q) => ({ ...q, id: byName.get(q.code + '|' + q.name) })),
      );
      await save(
        path + 'roles.json',
        positions.map((p) => ({ ...p, id: byName.get(p.club + '|' + p.name) })),
      );
      await save(path + 'provider.json', mappings);
      await save(path + 'catalogue.json', snap.data);
    } else equal((await state(db))?.id, previous.id);
  }
} finally {
  await db.close();
}
