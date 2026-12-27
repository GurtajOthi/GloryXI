import { empty, validate, type PlayerVersion, type Squad } from './squad';
export function serialize(s: Squad) {
  return JSON.stringify({
    schema: 1,
    formation: s.formation,
    assignments: s.assignments.map(({ slot, player }) => [
      slot,
      player.versionId,
    ]),
  });
}
export function recover(raw: string, players: PlayerVersion[]): Squad | null {
  try {
    const data = JSON.parse(raw);
    if (
      data.schema !== 1 ||
      !Array.isArray(data.assignments) ||
      data.assignments.length > 11
    )
      return null;
    const result = empty(data.formation);
    if (typeof data.formation !== 'string') return null;
    for (const entry of data.assignments) {
      if (!Array.isArray(entry) || entry.length !== 2) return null;
      const [slot, id] = entry;
      const player = players.find((p) => p.versionId === id);
      if (!player) return null;
      result.assignments.push({ slot, player });
    }
    return validate(result).valid ? result : null;
  } catch {
    return null;
  }
}
