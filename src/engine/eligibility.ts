import type { PlayerVersion } from './squad';
import type { FormationSlot } from './formations';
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
