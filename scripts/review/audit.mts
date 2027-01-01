import { layouts, type Position } from '../../src/engine/formations.ts';
import {
  supports,
  positions,
  type Model,
  preview,
} from '../../src/features/players/compatibility.ts';
import type { Squad } from '../squads/policy.mts';
type Pool = Map<Position, string[]>;
// Maximum bipartite matching. Vertex IDs can represent players or distinct clubs.
export function match(labels: Position[], pool: Pool) {
  const taken = new Map<string, number>();
  function place(slot: number, seen: Set<string>): boolean {
    for (const id of pool.get(labels[slot]!) ?? []) {
      if (seen.has(id)) continue;
      seen.add(id);
      const old = taken.get(id);
      if (old === undefined || place(old, seen)) {
        taken.set(id, slot);
        return true;
      }
    }
    return false;
  }
  const gaps = labels.filter((_, i) => !place(i, new Set()));
  return { gaps, taken };
}
export function shortage(labels: Position[], pool: Pool) {
  const { gaps } = match(labels, pool);
  const forced: Position[] = [],
    possible: Position[] = [];
  if (gaps.length)
    for (const role of new Set(labels)) {
      const same = labels.filter((x) => x === role);
      const rest = labels.filter((x) => x !== role);
      // Prefer this role first or last. Any independent matching extends to a maximum.
      const minimum = match(same, pool).gaps.length;
      const maximum = gaps.length - match(rest, pool).gaps.length;
      forced.push(...same.slice(0, minimum));
      possible.push(...same.slice(0, maximum));
    }
  return { gaps, forced, possible };
}
const modes: Model[] = ['natural', 'strict', 'compatible'];
export function audit(prior: Squad[], current: Squad[], options = preview) {
  const layoutsReport = [],
    scarcity = [],
    draft = [];
  const leagues = [...new Set(current.map((s) => s.players[0]!.leagueId))];
  for (const code of [...current.map((s) => s.code), ...leagues, 'combined']) {
    const select = (a: Squad[]) =>
      a.filter(
        (s) =>
          code === 'combined' ||
          s.code === code ||
          s.players[0]!.leagueId === code,
      );
    const cohort = select(current),
      clubs = cohort.map((s) => s.code);
    const before = select(prior).flatMap((s) =>
      s.players.filter((p) => p.ready),
    );
    const members = cohort.flatMap((s) => s.players.filter((p) => p.ready));
    for (const mode of modes) {
      const players = new Map<Position, string[]>(),
        providers = new Map<Position, string[]>();
      for (const role of positions) {
        const valid = members.filter((p) => supports(p, role, mode, options));
        players.set(
          role,
          valid.map((p) => p.id),
        );
        const available = cohort
          .filter((s) =>
            s.players.some((p) => p.ready && supports(p, role, mode, options)),
          )
          .map((s) => s.code);
        providers.set(role, available);
        scarcity.push({
          code,
          mode,
          role,
          people: valid.length,
          clubs: available.length,
          primary: members.filter((p) => p.primary === role).length,
          secondaryBefore: before.filter((p) => p.secondary.includes(role))
            .length,
          secondary: members.filter((p) => p.secondary.includes(role)).length,
        });
      }
      for (const layout of layouts) {
        const labels = layout.slots.map((x) => x.label);
        const results = shortage(labels, players);
        const previous = select(prior).every((s) =>
          s.formations.includes(layout.id),
        );
        layoutsReport.push({
          code,
          formation: layout.id,
          mode,
          baseline: clubs.length === 1 ? previous : null,
          filled: !results.gaps.length,
          ...results,
        });
        if (clubs.length === 1) continue;
        const assignment = match(labels, providers);
        // Hold back one or two slots. Fix a valid partial XI with distinct clubs.
        for (const i of labels.keys())
          for (const size of [1, 2]) {
            const rest = labels.filter(
              (_, j) =>
                j !== i && (size === 1 || j !== (i + 1) % labels.length),
            );
            const left = labels.filter(
              (_, j) =>
                j === i || (size === 2 && j === (i + 1) % labels.length),
            );
            const partial = match(rest, providers);
            const free = clubs.filter((c) => !partial.taken.has(c));
            const legal = free.filter((c) =>
              left.some((r) => providers.get(r)!.includes(c)),
            );
            const safe = legal.filter((c) =>
              left.some(
                (r, k) =>
                  providers.get(r)!.includes(c) &&
                  left.every(
                    (other, j) =>
                      j === k ||
                      providers
                        .get(other)!
                        .some((u) => u !== c && free.includes(u)),
                  ),
              ),
            );
            draft.push({
              code,
              mode,
              formation: layout.id,
              remaining: left,
              distinctXI: !assignment.gaps.length,
              validPartial: !partial.gaps.length,
              used: [...partial.taken.keys()],
              free: free.length,
              dead: free.length - legal.length,
              unsafe: legal.length - safe.length,
              safe: safe.length,
            });
          }
      }
    }
  }
  return { layoutsReport, scarcity, draft };
}
