export const roles = {
  GK: ['Goalkeeper', 'Protects the goal and starts attacks.'],
  RB: ['Right back', 'Defends the right flank and overlaps.'],
  LB: ['Left back', 'Defends the left flank and overlaps.'],
  RWB: ['Right wing-back', 'Covers the entire right flank.'],
  LWB: ['Left wing-back', 'Covers the entire left flank.'],
  CB: ['Centre-back', 'Guards central space and wins duels.'],
  CDM: ['Defensive midfielder', 'Screens the defence and recycles possession.'],
  CM: ['Central midfielder', 'Connects defence to attack and controls tempo.'],
  CAM: ['Attacking midfielder', 'Creates chances between the lines.'],
  RM: ['Right midfielder', 'Provides width and tracks back on the right.'],
  LM: ['Left midfielder', 'Provides width and tracks back on the left.'],
  RW: ['Right winger', 'Attacks from the right and supplies the box.'],
  LW: ['Left winger', 'Attacks from the left and supplies the box.'],
  CF: ['Centre-forward', 'Links play around the penalty area.'],
  ST: ['Striker', 'Leads the attack and finishes chances.'],
} as const;
export type Position = keyof typeof roles;
export interface FormationSlot {
  id: string;
  label: Position;
  role: string;
  x: number;
  y: number;
  eligible: readonly Position[];
}
export interface Formation {
  id: string;
  name: string;
  description: string;
  characteristics: string[];
  slots: FormationSlot[];
  rowCount: number;
}
const back: Position[] = ['LB', 'CB', 'CB', 'RB'],
  front: Position[] = ['LW', 'ST', 'RW'],
  pair: Position[] = ['ST', 'ST'],
  three: Position[] = ['CB', 'CB', 'CB'],
  wide: Position[] = ['LM', 'CM', 'CM', 'RM'];
function shape<T extends string>(
  name: T,
  description: string,
  characteristics: string[],
  ...rows: Position[][]
): Formation & { id: T } {
  rows.push(['GK']);
  const slots = rows.flatMap((line, r) =>
    line.map((label, i) => {
      const prefix =
        line.filter((p) => p === label).length === 1
          ? ''
          : i < (line.length - 1) / 2
            ? 'L'
            : i > (line.length - 1) / 2
              ? 'R'
              : '';
      const y = 0.113 + (0.714 * r) / (rows.length - 1);
      const gap =
        ([0, 0, 0.31, 0.26, 0.195, 0.166][line.length] ?? 0) *
        (0.91 + 0.14 * y);
      return {
        id: prefix + label,
        label,
        role: roles[label][0],
        eligible: [label],
        x: 0.5 + (i - (line.length - 1) / 2) * gap,
        y:
          y +
          (rows.length === 4 && (label === 'LW' || label === 'RW') ? 0.035 : 0),
      };
    }),
  );
  return {
    id: name,
    name,
    description,
    characteristics,
    slots,
    rowCount: rows.length,
  };
}
export const layouts = [
  shape(
    '4-3-3',
    'Three central midfielders support a wide attack.',
    ['Balanced', 'Width'],
    front,
    ['CM', 'CM', 'CM'],
    back,
  ),
  shape(
    '4-3-3 Holding',
    'A holding midfielder shields the back four.',
    ['Single pivot', 'Width'],
    front,
    ['CM', 'CM'],
    ['CDM'],
    back,
  ),
  shape(
    '4-3-3 Attack',
    'A playmaker feeds three forwards.',
    ['High press', 'Playmaker'],
    front,
    ['CAM'],
    ['CM', 'CM'],
    back,
  ),
  shape(
    '4-4-2',
    'Two banks of four behind a strike pair.',
    ['Compact', 'Two strikers'],
    pair,
    wide,
    back,
  ),
  shape(
    '4-2-3-1',
    'Two holding players support a line of creators.',
    ['Double pivot', 'Width'],
    ['ST'],
    ['LM', 'CAM', 'RM'],
    ['CDM', 'CDM'],
    back,
  ),
  shape(
    '4-1-2-1-2',
    'A diamond overloads central midfield.',
    ['Narrow', 'Diamond'],
    pair,
    ['CAM'],
    ['CM', 'CM'],
    ['CDM'],
    back,
  ),
  shape(
    '3-5-2',
    'Five midfielders control the centre.',
    ['Overload', 'Three backs'],
    pair,
    ['LM', 'CM', 'CDM', 'CM', 'RM'],
    three,
  ),
  shape(
    '3-4-3',
    'Wide forwards press from a back three.',
    ['High press', 'Width'],
    front,
    wide,
    three,
  ),
  shape(
    '5-3-2',
    'Wing-backs flank three centre-backs.',
    ['Deep block', 'Wing-backs'],
    pair,
    ['CM', 'CM', 'CM'],
    ['LWB', 'CB', 'CB', 'CB', 'RWB'],
  ),
  shape(
    '4-3-2-1',
    'Two supporting forwards play behind a striker.',
    ['Narrow', 'Support'],
    ['ST'],
    ['CF', 'CF'],
    ['CM', 'CM', 'CM'],
    back,
  ),
  shape(
    '4-2-2-2',
    'Two creators play ahead of a double pivot.',
    ['Double pivot', 'Two strikers'],
    pair,
    ['CAM', 'CAM'],
    ['CDM', 'CDM'],
    back,
  ),
];
export type FormationId = (typeof layouts)[number]['id'];
export const formations: string[] = layouts.map((f) => f.id);
export function layout(id: string) {
  return layouts.find((f) => f.id === id)!;
}
