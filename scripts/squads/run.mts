import { parseArgs } from 'node:util';
import { mkdirSync, writeFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { catalogue, findClub } from '../../src/data/clubs/catalogue.ts';
import { prepare } from '../players/store.mts';
import { diagnose } from '../players/roles.mts';
import { save } from '../pitch/client.mts';
import { commit, init, state } from './store.mts';
import { root, build } from './build.mts';
import type { Squad, Modern } from './policy.mts';
const { values: v } = parseArgs({
  options: {
    club: { type: 'string' },
    league: { type: 'string' },
    all: { type: 'boolean' },
    resume: { type: 'boolean' },
    report: { type: 'boolean' },
    validate: { type: 'boolean' },
    rollback: { type: 'string' },
    'dry-run': { type: 'boolean' },
  },
});
if (
  [v.club, v.league, v.all, v.resume, v.validate, v.report, v.rollback].filter(
    Boolean,
  ).length !== 1
)
  throw Error('Choose one squad operation');
const db = new PGlite(root + 'db');
try {
  await prepare(db);
  await init(db);
  const last = await state(db);
  const targets = catalogue.filter(
    (c) =>
      v.all ||
      v.league === c.leagueId ||
      v.club === c.code ||
      (v.resume && !last?.data.some((r) => r.code === c.code)),
  );
  if (!targets.length && (v.league || v.club)) throw Error('Unknown selector');
  const snap =
    targets.length || v.rollback
      ? await commit(db, targets.map(build), v.rollback, v['dry-run'])
      : last;
  if (!snap) throw Error('No checkpoint');
  const { id, data } = snap;
  const all = data.flatMap((r) => r.players);
  const active = all.filter((p) => p.member);
  if (
    new Set(active.map((p) => p.id)).size !== active.length ||
    all.some(
      (p) =>
        p.publication ||
        p.ready !== p.gameplay ||
        (p.ready && (!p.member || !p.primary)) ||
        (p.member && (p.departed || !p.identity)),
    )
  )
    throw Error('Invalid snapshot');
  console.log(
    id,
    data.length,
    all.length,
    active.length,
    all.filter((p) => p.ready).length,
  );
  if (!v.validate && !v['dry-run']) await report(id, data, all);
} finally {
  await db.close();
}
async function report(id: string, data: Squad[], all: Modern[]) {
  const dir = root + 'checkpoints/' + id + '/';
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const csv = (name: string, rows: Record<string, unknown>[]) => {
    const keys = Object.keys(rows[0] ?? {});
    const lines = rows.map((row) =>
      keys
        .map(
          (k) =>
            '"' +
            String(row[k] ?? '')
              .replace(/^([=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    );
    writeFileSync(dir + name + '.csv', [keys.join(','), ...lines].join('\n'), {
      mode: 0o600,
    });
  };
  const groups = [...new Set(all.map((p) => p.leagueId))].sort();
  const pools = [
    ...data.map((s) => ({ code: s.code, players: s.players })),
    ...groups.map((code) => ({
      code,
      players: all.filter((p) => p.leagueId === code),
    })),
    { code: 'combined', players: all },
  ];
  const coverage = pools.map(({ code, players }) => {
    const count = (f: (p: Modern) => boolean) => players.filter(f).length;
    const group = (g: string) => count((p) => p.member && p.group === g);
    const club = findClub(code);
    const audit = diagnose(players);
    return {
      code,
      club: club?.name,
      league: club?.leagueId,
      rows: players.length,
      identified: count((p) => p.identity),
      members: count((p) => p.member),
      GK: group('GK'),
      DF: group('DF'),
      MF: group('MF'),
      FW: group('FW'),
      eligible: count((p) => p.ready),
      secondary: count((p) => p.ready && !!p.secondary.length),
      officialBasis: count((p) => p.member && p.membershipBasis === 'official'),
      inferredPrimary: count((p) => p.ready && p.confidence === 'repeated'),
      pendingMembership: count((p) => !p.member && !p.departed),
      pendingRole: count((p) => p.member && !p.primary),
      missingNumber: count((p) => !p.number),
      unresolvedIdentity: count((p) => !p.identity),
      conflicts: count((p) => p.conflict),
      roleConflicts: count((p) => p.review.includes('Role conflict')),
      loans: count((p) => p.member && !!p.loan),
      emerging: count((p) => p.member && p.emerging),
      departures: count((p) => p.departed),
      pitch: count((p) => !!p.pitch),
      unlinkedSheets: data.find((r) => r.code === code)?.unmatched.length,
      formations: audit.filter((f) => !f.gaps.length).length,
      cleared: 0,
    };
  });
  console.table(
    coverage
      .slice(-groups.length - 1)
      .map(({ code, rows, members, eligible, secondary, formations }) => ({
        code,
        rows,
        members,
        eligible,
        secondary,
        formations,
      })),
  );
  csv('clubs', coverage);
  const byProvider = new Map(
    all.filter((p) => p.pitch).map((p) => [p.pitch, p]),
  );
  csv(
    'sheet-review',
    data.flatMap((s) =>
      s.unmatched.map((x) => ({
        code: s.code,
        name: x.name,
        player: x.player,
        latest: x.day,
        otherListing: byProvider.get(x.player)?.clubId,
        canonical: byProvider.get(x.player)?.id,
      })),
    ),
  );

  csv(
    'formations',
    pools.flatMap(({ code, players }) =>
      diagnose(players).map((f) => ({
        code,
        formation: f.id,
        fillable: !f.gaps.length,
        gaps: f.gaps,
      })),
    ),
  );
  csv(
    'positions',
    all.map((p) => ({
      id: p.id,
      club: p.clubId,
      name: p.name,
      primary: p.primary,
      secondary: p.secondary,
      confidence: p.confidence,
      eligible: p.ready,
      reason: p.review,
    })),
  );
  await save(dir + 'catalogue.json', data);
  await save(
    dir + 'review.json',
    data.map((s) => ({
      code: s.code,
      held: s.players.filter((p) => !p.ready),
      unmatched: s.unmatched,
    })),
  );
  await save(
    root + 'explorer.json',
    data.map(({ unmatched, ...s }) => ({
      ...s,
      extra: unmatched.map((x) => x.name),
      players: s.players
        .filter((p) => !p.departed)
        .map((p) => ({
          ...p,
          sources: undefined,
          sheets: undefined,
          roleStarts: undefined,
          matches: undefined,
          pitch: undefined,
        })),
    })),
  );
  await save(root + 'latest.json', { id, coverage });
}
