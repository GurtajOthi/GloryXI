import {
  formations,
  layout,
  type FormationSlot,
  type Position,
} from './formations';
export interface Player {
  id: string;
  displayName: string;
  fullName: string;
  nationality: string;
  portrait?: string;
}
export interface PlayerVersion extends Player {
  versionId: string;
  clubId: string;
  club?: string;
  season: string;
  primary: Position;
  secondary: Position[];
  rating?: number;
  attributes?: Partial<
    Record<
      | 'pace'
      | 'shooting'
      | 'passing'
      | 'dribbling'
      | 'defending'
      | 'physicality'
      | 'diving'
      | 'handling'
      | 'reflexes',
      number
    >
  >;
  statistics?: Record<string, number>;
  source: 'synthetic' | 'verified' | 'unverified';
}
export type PositionEligibility = 'natural' | 'secondary' | 'incompatible';
export function eligibility(
  p: PlayerVersion,
  slot: FormationSlot,
): PositionEligibility {
  if ((p.primary === 'GK') !== (slot.label === 'GK')) return 'incompatible';
  if (slot.eligible.includes(p.primary)) return 'natural';
  return p.secondary.some((role) => slot.eligible.includes(role))
    ? 'secondary'
    : 'incompatible';
}
export type SelectedPosition = string | null;
export interface PlayerAssignment {
  slot: string;
  player: PlayerVersion;
}
export interface SquadSlot extends FormationSlot {
  player?: PlayerVersion;
}
export interface Squad {
  formation: string;
  assignments: PlayerAssignment[];
  selected: SelectedPosition;
  moving: boolean;
  message: string;
}
export const empty = (formation = '4-3-3'): Squad => ({
  formation,
  assignments: [],
  selected: null,
  moving: false,
  message: '',
});
export type SquadValidationResult = {
  valid: boolean;
  complete: boolean;
  error: string;
  count: number;
};
export function validate({
  formation,
  assignments,
}: Squad): SquadValidationResult {
  const fail = (error: string) => ({
    valid: false,
    complete: false,
    error,
    count: 0,
  });
  if (!formations.includes(formation)) return fail('Unsupported formation.');
  const slots = new Set<string>(),
    people = new Set<string>(),
    versions = new Set<string>();
  for (const { slot, player: p } of assignments) {
    const target = layout(formation).slots.find((s) => s.id === slot);
    if (!target) return fail('Unknown position.');
    if (slots.has(slot)) return fail('That position is already occupied.');
    if (!p.id || !p.versionId || people.has(p.id) || versions.has(p.versionId))
      return fail('Only one version of each player can join your XI.');
    if (eligibility(p, target) === 'incompatible')
      return fail(p.displayName + ' cannot play ' + target.label + '.');
    people.add(p.id);
    versions.add(p.versionId);
    slots.add(slot);
  }
  return {
    valid: true,
    complete: slots.size === 11,
    error: '',
    count: slots.size,
  };
}
export function lineup(s: Squad): SquadSlot[] {
  return layout(s.formation).slots.map((slot) => ({
    ...slot,
    player: s.assignments.find((a) => a.slot === slot.id)?.player,
  }));
}

// Keep the cheapest partial assignment for each set of occupied destinations.
function match(s: Squad, formation: string) {
  const targets = layout(formation).slots;
  type Path = { cost: number; assignments: PlayerAssignment[] };
  let paths = new Map<number, Path>([[0, { cost: 0, assignments: [] }]]);
  for (const from of lineup(s)) {
    const player = from.player;
    if (!player) continue;
    const next = new Map<number, Path>();
    for (const [mask, path] of paths)
      targets.forEach((to, i) => {
        const bit = 1 << i;
        if (mask & bit) return;
        const fit = eligibility(player, to);
        if (fit === 'incompatible') return;
        const cost =
          path.cost +
          (fit === 'secondary' ? 1000 : 0) +
          (from.id === to.id ? 0 : 20) +
          Math.hypot(from.x - to.x, from.y - to.y);
        if (cost < (next.get(mask | bit)?.cost ?? Infinity))
          next.set(mask | bit, {
            cost,
            assignments: [...path.assignments, { slot: to.id, player }],
          });
      });
    paths = next;
  }
  return [...paths.values()].sort((a, b) => a.cost - b.cost)[0]?.assignments;
}
export type SquadAction =
  | { type: 'SELECT_POSITION'; slot: string; moving?: boolean }
  | { type: 'CANCEL_SELECTION' | 'RESET_SQUAD' }
  | { type: 'ASSIGN_PLAYER'; slot: string; player: PlayerVersion }
  | { type: 'MOVE_PLAYER' | 'SWAP_PLAYERS'; from: string; to: string }
  | { type: 'CHANGE_FORMATION'; formation: string }
  | { type: 'RESTORE_SQUAD'; squad: Squad };
export function apply(s: Squad, action: SquadAction): Squad {
  const reject = (message: string) => ({ ...s, message });
  let formation = s.formation,
    assignments = s.assignments,
    message = '';
  switch (action.type) {
    case 'SELECT_POSITION': {
      const slot = lineup(s).find((x) => x.id === action.slot);
      if (!slot || (action.moving && !slot.player))
        return reject('Select an available player.');
      return {
        ...s,
        selected: action.slot,
        moving: !!action.moving,
        message: '',
      };
    }
    case 'CANCEL_SELECTION':
      break;
    case 'RESET_SQUAD':
      return empty(formation);
    case 'RESTORE_SQUAD':
      ({ formation, assignments } = action.squad);
      break;
    case 'CHANGE_FORMATION': {
      if (!formations.includes(action.formation))
        return reject('Unsupported formation.');
      if (action.formation === formation) return s;
      formation = action.formation;
      const result = match(s, formation);
      if (!result)
        return reject(
          'Cannot fit all players in ' +
            formation +
            '. No compatible position for every player.',
        );
      assignments = result;
      break;
    }
    case 'ASSIGN_PLAYER':
      assignments = [
        ...assignments,
        { slot: action.slot, player: action.player },
      ];
      message = action.player.displayName + ' assigned to ' + action.slot + '.';
      break;
    default: {
      const swap = action.type === 'SWAP_PLAYERS';
      if (
        action.from === action.to ||
        !assignments.some((a) => a.slot === action.from) ||
        assignments.some((a) => a.slot === action.to) !== swap
      )
        return reject('Choose a different valid destination.');
      assignments = assignments.map((a) =>
        a.slot === action.from
          ? { ...a, slot: action.to }
          : a.slot === action.to
            ? { ...a, slot: action.from }
            : a,
      );
      message = swap
        ? 'Players swapped.'
        : 'Player moved to ' + action.to + '.';
    }
  }
  const next = { ...empty(formation), assignments, message };
  const result = validate(next);
  return result.valid ? next : reject(result.error);
}
