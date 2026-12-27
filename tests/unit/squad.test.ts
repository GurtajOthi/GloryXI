import { it, expect } from 'vitest';
import {
  layouts,
  formations,
  layout,
  type Position,
} from '@/engine/formations';
import {
  empty,
  apply,
  validate,
  eligibility,
  type PlayerVersion,
  type Squad,
} from '@/engine/squad';
import { serialize, recover } from '@/engine/recovery';
const player = (
  id: string,
  primary: Position,
  ...secondary: Position[]
): PlayerVersion => ({
  id,
  versionId: id + '1',
  displayName: id,
  fullName: id,
  nationality: 'Test',
  clubId: 'test',
  season: 'Test',
  primary,
  secondary,
  source: 'synthetic',
});
const add = (s: Squad, slot: string, p: PlayerVersion) =>
  apply(s, { type: 'ASSIGN_PLAYER', slot, player: p });
const a = player('A', 'CM', 'CDM'),
  b = player('B', 'CM'),
  c = player('C', 'CM');
const partial = add(add(empty(), 'LCM', a), 'CM', b);
it('has eleven distinct formations', () =>
  expect(new Set(formations).size).toBe(11));
it.each(layouts)('validates geometry and completes $name', (f) => {
  expect(f.slots).toHaveLength(11);
  expect(f.slots.filter((s) => s.label === 'GK')).toHaveLength(1);
  expect(new Set(f.slots.map((s) => s.id)).size).toBe(11);
  let squad = empty(f.id);
  for (const slot of f.slots) {
    expect(slot.x > 0 && slot.x < 1 && slot.y > 0 && slot.y < 1).toBe(true);
    expect(
      f.slots.filter(
        (t) => Math.abs(t.x - slot.x) < 0.14 && Math.abs(t.y - slot.y) < 0.135,
      ),
    ).toHaveLength(1);
    squad = add(squad, slot.id, player(slot.id, slot.label));
  }
  expect(validate(squad)).toMatchObject({ complete: true, count: 11 });
  expect(validate(apply(squad, { type: 'RESET_SQUAD' })).count).toBe(0);
});
it('requires explicit secondary roles and separates goalkeepers', () => {
  const slot = (id: string) =>
    layout('4-3-3 Holding').slots.find((x) => x.id === id)!;
  expect(eligibility(a, slot('LCM'))).toBe('natural');
  expect(eligibility(a, slot('CDM'))).toBe('secondary');
  expect(eligibility(b, slot('CDM'))).toBe('incompatible');
  expect(eligibility(player('K', 'GK', 'CM'), slot('LCM'))).toBe(
    'incompatible',
  );
  expect(eligibility(player('D', 'CM', 'GK'), slot('GK'))).toBe('incompatible');
});
it('rejects duplicate identities, versions, occupied slots and invalid roles', () => {
  for (const [slot, p] of [
    ['RCM', { ...a, versionId: 'other' }],
    ['RCM', { ...c, versionId: a.versionId }],
    ['CM', c],
    ['GK', c],
    ['bad', c],
  ] as const) {
    expect(add(partial, slot, p).assignments).toBe(partial.assignments);
  }
});
it('moves and swaps atomically without advancing the draft', () => {
  const moved = apply(partial, { type: 'MOVE_PLAYER', from: 'CM', to: 'RCM' });
  expect(moved.assignments[1]?.slot).toBe('RCM');
  expect(
    apply(partial, { type: 'MOVE_PLAYER', from: 'CM', to: 'GK' }).assignments,
  ).toBe(partial.assignments);
  const swapped = apply(moved, {
    type: 'SWAP_PLAYERS',
    from: 'LCM',
    to: 'RCM',
  });
  expect(swapped.assignments.map((x) => x.slot)).toEqual(['RCM', 'LCM']);
  expect(validate(swapped).count).toBe(2);
  const holding = add(
    add(empty('4-3-3 Holding'), 'LCM', a),
    'CDM',
    player('specialist', 'CDM'),
  );
  expect(
    apply(holding, { type: 'SWAP_PLAYERS', from: 'LCM', to: 'CDM' })
      .assignments,
  ).toBe(holding.assignments);
});
it('avoids a greedy dead end and refuses impossible changes', () => {
  const action = {
    type: 'CHANGE_FORMATION',
    formation: '4-3-3 Holding',
  } as const;
  const squad = add(partial, 'RCM', c);
  const changed = apply(squad, action);
  expect(changed.assignments.find((x) => x.player.id === 'A')?.slot).toBe(
    'CDM',
  );
  expect(validate(changed).count).toBe(3);
  expect(apply(squad, action)).toEqual(changed);
  const failed = apply(squad, { type: 'CHANGE_FORMATION', formation: '4-4-2' });
  expect(failed.formation).toBe(squad.formation);
  expect(failed.assignments).toBe(squad.assignments);
});
it('prefers natural roles then keeps matching slots', () => {
  const start = add(empty('4-3-3 Holding'), 'CDM', a);
  expect(
    apply(start, { type: 'CHANGE_FORMATION', formation: '3-5-2' })
      .assignments[0]?.slot,
  ).toBe('LCM');
  expect(
    apply(partial, { type: 'CHANGE_FORMATION', formation: '4-4-2' })
      .assignments[0]?.slot,
  ).toBe('LCM');
});
it('round trips version IDs and refuses invalid saves', () => {
  expect(recover(serialize(partial), [a, b])?.assignments).toEqual(
    partial.assignments,
  );
  for (const raw of [
    '{',
    '{}',
    serialize(partial).replace('4-3-3', 'unknown'),
    serialize(partial).replace('LCM', 'GK'),
    serialize(partial).replace('B1', 'A1'),
    serialize(partial).replace('LCM', 'CM'),
    serialize(partial).replace('A1', 'gone'),
    serialize(partial).replace('schema":1', 'schema":2'),
  ])
    expect(recover(raw, [a, b])).toBeNull();
});
it('survives selection and rejects invalid restore, movement and formation requests', () => {
  const selected = apply(partial, {
    type: 'SELECT_POSITION',
    slot: 'LCM',
    moving: true,
  });
  expect(selected.selected).toBe('LCM');
  expect(validate(selected).count).toBe(2);
  expect(apply(selected, { type: 'CANCEL_SELECTION' }).selected).toBeNull();
  for (const next of [
    apply(partial, { type: 'MOVE_PLAYER', from: 'LCM', to: 'CM' }),
    apply(partial, { type: 'CHANGE_FORMATION', formation: 'not a formation' }),
    apply(partial, {
      type: 'RESTORE_SQUAD',
      squad: {
        ...partial,
        assignments: [...partial.assignments, ...partial.assignments],
      },
    }),
  ])
    expect(next.assignments).toBe(partial.assignments);
});
