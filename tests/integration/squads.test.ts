// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { it, expect } from 'vitest';
import { catalogue } from '@/data/clubs/catalogue';
import { prepare } from '../../scripts/players/store.mts';
import { commit, init, state } from '../../scripts/squads/store.mts';
import {
  eligible,
  roleEvidence,
  chooseMatch,
  reconcile,
  type Sheet,
  type Squad,
} from '../../scripts/squads/policy.mts';
import { observed } from '../../scripts/squads/grid.mts';
function sample(i: number) {
  const c = catalogue[i]!;
  return {
    code: c.code,
    source: { at: '2027-01-01T00:00:00Z', url: 'https://example.org/list' },
    sourceCount: 1,
    publication: 'blocked',
    players: [
      {
        name: 'Identical Name',
        short: 'Name',
        nations: [],
        born: null,
        external: 'Q' + (i + 1),
        pitch: null,
        id: 'wd-Q' + (i + 1),
        number: null,
        identity: true,
        member: true,
        gameplay: true,
        ready: true,
        publication: false,
        primary: 'GK',
        secondary: [],
        season: c.season,
        clubId: c.id,
        leagueId: c.leagueId,
        review: [],
      },
    ],
  } as unknown as Squad;
}
it('resumes five leagues, preserves distinct namesakes, catches conflicting clubs and restores history', async () => {
  const db = new PGlite();
  try {
    await prepare(db);
    await init(db);
    const all = catalogue.map((_, i) => sample(i));
    await commit(db, all.slice(0, 20), undefined, true);
    expect(await state(db)).toBeUndefined();
    const first = await commit(db, all.slice(0, 20));
    const full = await commit(db, all.slice(20));
    expect(
      new Set(full.data.flatMap((s) => s.players.map((p) => p.id))).size,
    ).toBe(96);
    expect((await commit(db, all)).id).toBe(full.id);
    const bad = sample(1);
    bad.players[0]!.publication = true as false;
    await expect(commit(db, [sample(0), bad])).rejects.toThrow();
    expect((await state(db))?.id).toBe(full.id);
    const move = sample(1),
      arrived = move.players[0]!;
    arrived.external = 'Q1';
    arrived.loan = true;
    const conflict = await commit(db, [move]);
    expect(
      conflict.data.flatMap((r) => r.players).filter((p) => !p.member),
    ).toHaveLength(2);
    const old = sample(0);
    Object.assign(old.players[0]!, {
      member: false,
      ready: false,
      gameplay: false,
      departed: true,
    });
    const ok = await commit(db, [old, move]);
    expect(
      ok.data
        .flatMap((r) => r.players)
        .filter((p) => p.member && p.external === 'Q1'),
    ).toHaveLength(1);
    await expect(db.exec('delete from squad_reviews')).rejects.toThrow(
      /immutable/,
    );
    expect((await commit(db, [], first.id)).data).toEqual(first.data);
  } finally {
    await db.close();
  }
}, 30000);
it('requires senior evidence for emerging players and keeps non-playing seniors', () => {
  const f = {
    current: true,
    identity: true,
    independent: true,
    emerging: true,
    involved: false,
    departed: false,
    officialSenior: false,
  };
  expect(eligible(f)).toBe(false);
  for (const change of [
    { officialSenior: true },
    { involved: true },
    { emerging: false },
  ])
    expect(eligible({ ...f, ...change })).toBe(true);
  expect(eligible({ ...f, involved: true, current: false })).toBe(false);
  expect(eligible({ ...f, officialSenior: true, departed: true })).toBe(false);
});
it('counts separate starts and resists ambiguous or numberless matches', () => {
  const rows = ['1', '2', '3'].map(
    (day) =>
      ({
        day,
        role: observed('4-2-3-1', 83),
        starter: true,
        appearance: true,
        player: 'one',
        name: 'José',
        number: 9,
      }) as Sheet,
  );
  expect(roleEvidence('Midfielder', rows.slice(1), false).primary).toBeNull();
  expect(roleEvidence('Attacking midfielder', rows, false).secondary).toEqual([
    'RW',
  ]);
  expect(roleEvidence('Goalkeeper', rows, true).conflict).toBe(true);
  expect(chooseMatch(['Jose'], null, rows)).toBeNull();
  expect(chooseMatch(['Jose'], 9, rows)).toBe('one');
  expect(
    chooseMatch(['Jose'], 9, [...rows, { ...rows[0]!, player: 'two' }]),
  ).toBeNull();
});

it('holds a newer conflicting sheet without transferring the player automatically', () => {
  const first = sample(0),
    second = sample(1);
  Object.assign(first.players[0]!, {
    pitch: 'p_abcdef',
    latestSheet: '2026-09-01',
  });
  second.unmatched = [
    { code: second.code, player: 'p_abcdef', day: '2026-10-01' } as Sheet,
  ];
  reconcile([first, second]);
  expect(first.players[0]?.ready).toBe(false);
  expect(second.players).toHaveLength(1);
});
