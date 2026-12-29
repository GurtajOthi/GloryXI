// @vitest-environment node
import { linkReviewed } from '../../scripts/pitch/link.mts';
import { PGlite } from '@electric-sql/pglite';
import { it, expect } from 'vitest';
import { prepare, stage, register } from '../../scripts/players/store.mts';
import {
  reconcile,
  fingerprint,
  official,
} from '../../scripts/players/reconcile.mts';
import { rolesFromLabel, fillable } from '../../scripts/players/roles.mts';
import {
  matches,
  type Batch,
  type Candidate,
  type Review,
} from '@/features/players/model';
import { findClub } from '@/data/clubs/catalogue';
import { layouts } from '@/engine/formations';
const source = {
  at: '2026-12-28T00:00:00Z',
  url: 'https://en.wikipedia.org/w/index.php?oldid=1',
};
function person(
  qid: string,
  number: number | null = 1,
  label = 'Centre-back, Left-back',
): Candidate {
  return {
    name: 'Éxample Ñame',
    group: 'DF',
    number,
    link: null,
    nation: 'ESP',
    note: null,
    bio: {
      source,
      qid,
      team: 'Arsenal',
      full: null,
      position: label,
      born: qid === 'Q1' ? '2001-01-01' : '2002-01-01',
      number: number === null ? null : String(number),
    },
  };
}
function fixture(rows: Candidate[], code = 'ARS') {
  const evidence: Batch = { source, code, rows };
  const review: Review = {
    fingerprint: fingerprint([evidence, {}]),
    official: official[code]!,
    listed: rows.length,
    extra: [],
    exceptions: {},
    identities: {},
    corrections: {},
    date: '2026-12-28',
  };
  return { evidence, report: reconcile(evidence, {}, review) };
}
it('keeps namesakes distinct, removes accent barriers and preserves explicit roles', () => {
  const r = fixture([person('Q1'), person('Q2', null)]).report;
  expect(r.duplicates).toBe(0);
  expect(r.players[1]?.number).toBeNull();
  const first = r.players[0]!;
  expect(first.secondary).toEqual(['LB']);
  expect(matches(first, 'example name', 'LB', 'ESP')).toBe(true);
  expect(matches(first, 'example name', 'GK', '')).toBe(false);
  expect(first).not.toHaveProperty('rating');
  expect(rolesFromLabel('Right wing-backright-back')).toEqual({
    primary: 'RWB',
    secondary: ['RB'],
  });
});
it('isolates bad rows and excludes ambiguous roles, youth and outgoing loans', () => {
  const sample = person('Q1', null, 'Defender');
  expect(fixture([sample]).report.players[0]?.ready).toBe(false);
  expect(fixture([{ ...sample, number: -1 }]).report.rejected.length).toBe(1);
  expect(
    fixture([{ ...sample, note: '(on loan to Example)' }]).report.players[0]
      ?.member,
  ).toBe(false);
  expect(
    fixture([{ ...sample, bio: { ...sample.bio!, team: 'Arsenal U21' } }])
      .report.players[0]?.member,
  ).toBe(false);
  expect(fixture([sample, sample]).report.duplicates).toBe(1);
  expect(reconcile(fixture([sample]).evidence).players[0]?.member).toBe(false);
  expect(() => fixture([sample], 'CHE')).toThrow();
});
it('requires eleven distinct compatible players per formation', () => {
  const p = fixture([person('Q1')]).report.players[0]!;
  for (const layout of layouts) {
    const xi = layout.slots.map((s, i) => ({
      ...p,
      id: String(i),
      primary: s.label,
      secondary: [],
    }));
    expect(fillable(xi)).toContain(layout.id);
    expect(fillable(xi.slice(1))).not.toContain(layout.id);
    expect(fillable(xi.map((x) => ({ ...x, ready: false })))).toEqual([]);
  }
});
it('reuses IDs, protects history and rolls back a conflicting second club', async () => {
  const db = new PGlite();
  try {
    await prepare(db);
    const item = fixture([person('Q1'), person('Q2', null)]);
    const first = (await stage(db, [item]))[0]!;
    expect((await stage(db, [item]))[0]?.players).toEqual(first.players);
    const counts = async () =>
      (
        await db.query(
          'select (select count(*)::int from players) people,(select count(*)::int from pilot_batches) batches,(select count(*)::int from pilot_observations) observations',
        )
      ).rows;
    expect(await counts()).toEqual([
      { people: 2, batches: 1, observations: 2 },
    ]);
    const mapping = {
      external: 'p_ABC123',
      player: first.players[0]!.id,
      club: first.players[0]!.clubId,
      shirt: 1,
    };
    await expect(
      linkReviewed(
        db,
        [mapping, { ...mapping, external: 'p_QWE123' }],
        source.at,
      ),
    ).rejects.toThrow('Conflicting mapping');
    const links = async () =>
      (
        await db.query(
          "select player_id from external_ids where source_id='pitchapi'",
        )
      ).rows;
    expect(await links()).toEqual([]);
    await linkReviewed(db, [mapping], source.at);
    await linkReviewed(db, [mapping], source.at);
    expect(await links()).toEqual([{ player_id: mapping.player }]);
    const away = person('Q1');
    away.bio!.team = 'Barcelona';
    const conflict = fixture([away], 'BAR');
    await expect(
      stage(db, [fixture([person('Q3')], 'UDI'), conflict]),
    ).rejects.toThrow('Conflicting');
    expect(await counts()).toEqual([
      { people: 2, batches: 1, observations: 2 },
    ]);
    const invalid = fixture([person('Q1')]);
    invalid.report.players[0]!.season = 'old';
    await expect(stage(db, [invalid])).rejects.toThrow('Mismatched');
    const home = findClub('ARS')!.id,
      other = findClub('BAR')!.id;
    const start = {
      id: 'a',
      playerId: first.players[0]!.id,
      clubId: home,
      starts: '2026-08-02',
      loan: false,
      shirt: null,
      sourceId: 'wikidata',
    };
    await register(db, start);
    await register(db, start);
    const loan = {
      ...start,
      id: 'b',
      starts: '2026-10-01',
      clubId: other,
      loan: true,
    };
    await register(db, loan);
    await expect(
      register(db, { ...loan, id: 'bad', starts: '2026-09-01' }),
    ).rejects.toThrow();
    const active = async () =>
      (await db.query('select id from registrations where active')).rows;
    expect(await active()).toEqual([{ id: 'b' }]);
    await register(db, { ...start, id: 'c', starts: '2026-11-01' });
    await register(db, {
      ...start,
      id: 'd',
      starts: '2026-12-01',
      clubId: other,
    });
    await register(
      db,
      { ...start, id: 'e', starts: '2026-12-10', clubId: other },
      true,
    );
    expect(await active()).toEqual([]);
    expect(
      (
        await db.query(
          "select report->'players'->0->>'clubId' club from pilot_batches",
        )
      ).rows,
    ).toEqual([{ club: home }]);
    expect(
      (await db.query('select * from snapshots where published_at is not null'))
        .rows,
    ).toEqual([]);
  } finally {
    await db.close();
  }
}, 30000);

it('requires independent evidence for an identity without a provider ID', () => {
  const candidate = person('Q1');
  delete candidate.bio!.qid;
  const { evidence } = fixture([candidate]);
  const id = 'local-3e390ef2-0439-4b90-a56e-71a5ac912da5';
  const review: Review = {
    fingerprint: fingerprint([evidence, {}]),
    official: official.ARS!,
    listed: 1,
    extra: [],
    exceptions: {},
    identities: { [candidate.name]: id },
    corrections: {},
    date: '2026-12-28',
  };
  expect(reconcile(evidence, {}, review).rejected).toHaveLength(1);
  review.corrections[candidate.name] = {
    evidence: 'https://example.org/player',
    reason: 'Club and birth date checked',
    born: '2001-01-01',
  };
  expect(reconcile(evidence, {}, review).players[0]).toMatchObject({
    external: null,
    id,
    ready: true,
  });
});
