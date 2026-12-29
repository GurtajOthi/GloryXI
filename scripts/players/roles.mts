import { position } from '../../src/server/data/normalize.ts';
import { layouts, type Position } from '../../src/engine/formations.ts';
import type { PlayerRow } from '../../src/features/players/model.ts';
// Infobox list items sometimes have no intervening whitespace.
const role =
  /^(?:(?:attacking|central|defensive|left|right|wide) midfielder|(?:right|left)[ -]wing[ -]back|(?:right|left|centre|center|full)[ -]back|(?:left|right) winger|(?:centre|center)[ -]forward|second striker|goalkeeper|defender|midfielder|winger|striker|forward|[A-Z]{2,3}\b)/i;
export function rolesFromLabel(label: string | null) {
  let rest = label?.trim() || '';
  const parts: (Position | null)[] = [];
  while (rest) {
    const token = rest.match(role)?.[0];
    if (!token) return { primary: null, secondary: [] };
    parts.push(position(token));
    rest = rest
      .slice(token.length)
      .replace(/^[\s,;/]+/, '')
      .replace(/^(?:and|or) /i, '');
  }
  const primary = parts[0] ?? null;
  const secondary = parts
    .slice(1)
    .filter((r): r is Position => r !== null && r !== primary);
  if (secondary.some((r) => (r === 'GK') !== (primary === 'GK')))
    return { primary: null, secondary: [] };
  return { primary, secondary: [...new Set(secondary)] };
}
// Augmenting paths let a versatile player move if a specialist needs a slot.
export function diagnose(players: PlayerRow[]) {
  const pool = players.filter((p) => p.ready);
  return layouts.map(({ id, slots }) => {
    const assigned = new Map<string, number>();
    function place(i: number, seen: Set<string>): boolean {
      const slot = slots[i]!;
      for (const p of pool) {
        if (
          seen.has(p.id) ||
          ![p.primary, ...p.secondary].some(
            (r) =>
              r &&
              slot.eligible.includes(r) &&
              (r === 'GK') === (slot.label === 'GK'),
          )
        )
          continue;
        seen.add(p.id);
        const old = assigned.get(p.id);
        if (old === undefined || place(old, seen)) {
          assigned.set(p.id, i);
          return true;
        }
      }
      return false;
    }
    return {
      id,
      gaps: slots.filter((_, i) => !place(i, new Set())).map((s) => s.label),
    };
  });
}

export function fillable(players: PlayerRow[]) {
  return diagnose(players)
    .filter((f) => !f.gaps.length)
    .map((f) => f.id);
}
