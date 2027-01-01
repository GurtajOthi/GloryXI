import { roles, type Position } from '../../engine/formations.ts';
import type { PlayerRow } from './model.ts';
export type Model = 'natural' | 'strict' | 'compatible';
export type Fit =
  'natural' | 'secondary' | 'compatible' | 'emergency' | 'incompatible';
export type Options = {
  wide: boolean;
  backs: boolean;
  centralAttack: boolean;
  holdingToCentre: boolean;
};
export const preview: Options = {
  wide: true,
  backs: true,
  centralAttack: true,
  holdingToCentre: true,
};
const pairs: Record<keyof Options, string[]> = {
  wide: ['LW-LM', 'RW-RM', 'LM-LW', 'RM-RW'],
  backs: ['LB-LWB', 'RB-RWB', 'LWB-LB', 'RWB-RB'],
  centralAttack: ['ST-CF', 'CF-ST'],
  holdingToCentre: ['CDM-CM'],
};
export const positions = Object.keys(roles) as Position[];
type Profile = Pick<PlayerRow, 'primary' | 'secondary'>;
export function classify(p: Profile, target: Position, options = preview): Fit {
  if (!p.primary) return 'incompatible';
  if (p.primary === target) return 'natural';
  if (target === 'GK' || p.primary === 'GK') return 'incompatible';
  if (p.secondary.includes(target)) return 'secondary';
  // Never chain exceptions through secondary or compatible positions.
  const edge = p.primary + '-' + target;
  if (
    (Object.keys(options) as (keyof Options)[]).some(
      (k) => options[k] && pairs[k].includes(edge),
    )
  )
    return 'compatible';
  if (['CAM-CM', 'CM-CAM', 'CM-CDM'].includes(edge)) return 'emergency';
  return 'incompatible';
}
export function previewRoles(p: Profile, options = preview) {
  return positions.filter((r) => classify(p, r, options) === 'compatible');
}
export function supports(
  p: Profile,
  role: Position,
  model: Model = 'strict',
  options = preview,
) {
  const fit = classify(p, role, options);
  return (
    fit === 'natural' ||
    (model !== 'natural' && fit === 'secondary') ||
    (model === 'compatible' && fit === 'compatible')
  );
}
