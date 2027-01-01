import { fold } from '../../src/data/clubs/catalogue.ts';
import type { RecordData } from '../pitch/client.mts';

const normalize = (s: string) => fold(s.replaceAll('ı', 'i'));
function shorterForm(name: string, full: unknown) {
  if (typeof full !== 'string') return false;
  const words = (s: string) =>
    s.trim().split(/\s+/).map(normalize).filter(Boolean);
  const tokens = words(name),
    all = words(full);
  if (tokens.length < 2 || tokens[0] !== all[0] || tokens.length >= all.length)
    return false;
  let i = 0;
  for (const token of all) if (tokens[i] === token) i++;
  return i === tokens.length;
}
// A spelling can corroborate a stable identifier but never create a link.
export function resolver(
  people: RecordData[],
  current: { id: string | null; pid: string; name: string }[],
) {
  const index = new Map<string, RecordData>(),
    names = new Map<string, Set<string>>(),
    reverse = new Map<string, string>();
  const roster = new Map(
    people.filter((p) => p.identity && p.id).map((p) => [String(p.id), p]),
  );
  function assign(pid: string, person: RecordData, name: string) {
    const key = String(person.id);
    if (
      (index.has(pid) && index.get(pid)?.id !== key) ||
      (reverse.has(key) && reverse.get(key) !== pid)
    )
      throw Error('Conflicting provider mapping');
    index.set(pid, person);
    reverse.set(key, pid);
    const labels = names.get(pid) ?? new Set<string>();
    for (const label of [
      name,
      person.name,
      person.full,
      ...(Array.isArray(person.aliases) ? person.aliases : []),
    ])
      if (typeof label === 'string' && normalize(label))
        labels.add(normalize(label));
    names.set(pid, labels);
  }
  for (const p of roster.values())
    if (p.pitch) assign(String(p.pitch), p, String(p.name));
  for (const r of current)
    if (r.id) {
      const person = roster.get(r.id);
      if (!person) throw Error('Unknown roster identity');
      assign(r.pid, person, r.name);
    }
  return {
    index,
    identify: (pid: string, name: string) =>
      names.get(pid)?.has(normalize(name)) ||
      shorterForm(name, index.get(pid)?.full)
        ? index.get(pid)
        : undefined,
  };
}
