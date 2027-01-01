import { gridRole } from '../pitch/measure.mts';
import type { Position } from '../../src/engine/formations.ts';
// Only observed shape/slot pairs. A grid describes the starting line, not actions.
export function observed(shape: string, slot: unknown): Position | null {
  if (typeof slot !== 'number') return null;
  const known = gridRole(shape, slot);
  if (known) return known;
  if (shape.startsWith('4-') && [32, 34, 36, 38].includes(slot))
    return slot === 32 ? 'RB' : slot === 38 ? 'LB' : 'CB';
  if (shape.startsWith('5-')) {
    if ([33, 35, 37].includes(slot)) return 'CB';
    if (slot === 51 || slot === 59) return slot === 51 ? 'RWB' : 'LWB';
  }
  if (shape.endsWith('-1') && slot === 115) return 'ST';
  if (shape.endsWith('-2') && [104, 106].includes(slot)) return 'ST';
  if (shape.endsWith('-3') && [103, 105, 107].includes(slot))
    return slot === 103 ? 'RW' : slot === 107 ? 'LW' : 'CF';
  if (shape === '4-2-3-1') {
    if (slot === 83 || slot === 87) return slot === 83 ? 'RW' : 'LW';
    if (slot === 64 || slot === 66) return 'CDM';
  }
  if (shape === '3-4-2-1') {
    if (slot === 105) return 'CF';
    if (slot === 84 || slot === 86) return 'CAM';
    if (slot === 64 || slot === 66) return 'CM';
    if (slot === 62 || slot === 68) return slot === 62 ? 'RWB' : 'LWB';
  }
  if (
    ['4-3-3', '5-3-2', '4-5-1'].includes(shape) &&
    [73, 75, 77].includes(slot)
  )
    return 'CM';
  if (['3-5-2', '3-5-1-1'].includes(shape) && [71, 79].includes(slot))
    return slot === 71 ? 'RWB' : 'LWB';
  if (['4-4-2', '3-4-3', '5-4-1', '4-4-1-1'].includes(shape)) {
    if ([74, 76].includes(slot)) return 'CM';
    if (slot === 72 || slot === 78) return slot === 72 ? 'RM' : 'LM';
  }
  if (shape === '4-1-4-1') {
    if (slot === 65) return 'CDM';
    if ([84, 86].includes(slot)) return 'CM';
    if ([82, 88].includes(slot)) return slot === 82 ? 'RM' : 'LM';
  }
  return null;
}
