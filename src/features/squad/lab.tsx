import { layout, type Position } from '@/engine/formations';
import { apply, empty, type PlayerVersion, type Squad } from '@/engine/squad';
const roster: [string, string, Position, number, ...Position[]][] = [
  ['Milo Vega', 'Spain', 'LW', 92, 'RW', 'LM', 'CF'],
  ['Téo Silva', 'Portugal', 'ST', 97, 'CF'],
  ['Luca Riva', 'Italy', 'RW', 88, 'LW', 'RM', 'CF'],
  ['Eli Hart', 'England', 'CM', 84, 'CDM', 'CAM'],
  ['Enzo Fontaine', 'France', 'CM', 90, 'CAM'],
  ['Isaac Berg', 'Germany', 'CM', 79, 'CDM', 'CB'],
  ['Noé Sol', 'Spain', 'LB', 76, 'LWB', 'LM'],
  ['Jonas Klein', 'Germany', 'CB', 86, 'CDM'],
  ['Marc Voss', 'France', 'CB', 82, 'RB'],
  ['Nico Dane', 'England', 'RB', 74, 'RWB', 'RM'],
  ['Luis Cruz', 'Spain', 'GK', 93],
  ['Adrian Van der Linden', 'Netherlands', 'CB', 68],
  ['Lev Rossi', 'Italy', 'ST', 85, 'LW'],
  ['Noah Blanc', 'France', 'LM', 77, 'LW', 'LWB'],
  ['Kian West', 'England', 'RM', 83, 'RW', 'RWB'],
  ['Leo Stern', 'Germany', 'CDM', 91, 'CM'],
  ['Nils Reed', 'England', 'CDM', 81, 'CB'],
  ['Rui Luna', 'Spain', 'CAM', 87, 'CM'],
  ['Nico Petit', 'France', 'CAM', 75, 'CF'],
  ['Alex Fenn', 'England', 'LWB', 84, 'LB'],
  ['Julio Mar', 'Spain', 'RWB', 89, 'RB'],
  ['Paul Rio', 'France', 'CF', 90, 'ST'],
  ['Mika Frost', 'Germany', 'CF', 80, 'CAM'],
  ['Ivan Rose', 'England', 'GK', 70],
];
export const players: PlayerVersion[] = roster.map(
  ([fullName, nationality, primary, rating, ...secondary], i) => ({
    id: 'demo-' + i,
    versionId: 'demo-' + i + '-a',
    displayName: fullName.slice(fullName.indexOf(' ') + 1),
    fullName,
    nationality,
    primary,
    secondary,
    rating,
    clubId: 'north',
    club: 'Northlight FC',
    season: '2008/09',
    source: 'synthetic',
  }),
);
players.push({
  ...players[0]!,
  versionId: 'demo-0-b',
  season: '2013/14',
  rating: 89,
});
export function preset(formation: string, count: number) {
  let result = empty(formation);
  for (const slot of layout(formation).slots.slice(0, count)) {
    const player = players.find(
      (p) =>
        p.primary === slot.label &&
        !result.assignments.some((a) => a.player.id === p.id),
    )!;
    result = apply(result, { type: 'ASSIGN_PLAYER', player, slot: slot.id });
  }
  return result;
}
export function Tools({
  squad,
  load,
}: {
  squad: Squad;
  load: (s: Squad) => void;
}) {
  return (
    <div className="lab">
      <strong>Synthetic XI · Dev only</strong>
      <div>
        {(['Empty', 'Partial', 'Full XI'] as const).map((label, i) => (
          <button
            key={label}
            onClick={() => {
              if (
                !squad.assignments.length ||
                window.confirm('Replace the current test squad?')
              )
                load(preset(squad.formation, [0, 5, 11][i]!));
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
