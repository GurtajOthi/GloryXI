import { deepStrictEqual, equal } from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { read, root } from '../squads/build.mts';
import { type Squad, type Sheet } from '../squads/policy.mts';
import { diagnose } from '../players/roles.mts';
export const baseline =
  '3bc199f01014e1b6cd074bf4dd2f6764e9519300932cd9d32e1b875ae7f89801';
export async function reproduce(db: PGlite) {
  const a = read<Squad[]>(root + 'checkpoints/' + baseline + '/catalogue.json');
  deepStrictEqual(
    (
      await db.query<{ data: Squad[] }>(
        'select data from squad_reviews where id=$1',
        [baseline],
      )
    ).rows[0]?.data,
    a,
  );
  const players = a.flatMap((s) => s.players),
    unmatched = a.flatMap((s) => s.unmatched),
    ready = players.filter((p) => p.ready);
  const games = [...new Set(players.map((p) => p.leagueId))].flatMap((l) =>
    read<Sheet[]>(root + l + '.json'),
  );
  const audit = a.map((s) => diagnose(s.players));
  const gaps = Object.fromEntries(
    [...new Set(audit.flat(2).flatMap((f) => f.gaps))].map((r) => [
      r,
      audit.flat().filter((f) => f.gaps.includes(r)).length,
    ]),
  );
  deepStrictEqual(gaps, {
    RM: 302,
    LM: 253,
    CM: 237,
    ST: 130,
    CF: 86,
    LW: 84,
    RW: 72,
    CDM: 51,
    LWB: 44,
    CAM: 40,
    RWB: 40,
    LB: 12,
    CB: 11,
    RB: 3,
  });
  equal(new Set(a.map((s) => s.code)).size, 96);
  deepStrictEqual(
    [
      players.length,
      new Set(players.filter((x) => x.identity).map((x) => x.id)).size,
      players.filter((x) => x.member).length,
      ready.length,
      ready.filter((x) => x.secondary.length).length,
      ready.flatMap((x) => x.secondary).length,
      players.filter((x) => !x.identity).length,
      players.filter((x) => !x.member && !x.departed).length,
      players.filter((x) => x.member && !x.primary).length,
      ready.filter((x) => x.confidence === 'repeated').length,
      unmatched.length,
      unmatched.filter((x) => players.some((y) => y.pitch === x.player)).length,
      new Set(games.map((x) => x.match)).size,
      audit.flat().filter((x) => !x.gaps.length).length,
      audit.filter((group) => group.every((f) => f.gaps.length)).length,
    ],
    [
      2668, 2610, 2426, 2094, 618, 708, 57, 239, 332, 497, 476, 70, 764, 287,
      16,
    ],
  );
  return { a, games };
}
