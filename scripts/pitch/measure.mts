import { id, list, record, type RecordData } from './client.mts';
export function statLine(groups: unknown) {
  const values: Record<string, number> = {};
  for (const group of list(groups)) {
    for (const raw of Object.values(record(group.stats))) {
      const entry = record(raw);
      if (typeof entry.key !== 'string' || !entry.key || !entry.stat) continue;
      const stat = record(entry.stat);
      for (const k of ['value', 'total']) {
        const n = stat[k];
        if (typeof n === 'number' && Number.isFinite(n))
          values[entry.key + (k === 'total' ? '_total' : '')] = n;
      }
    }
  }
  return values;
}
export function lineup(data: RecordData, match: RecordData) {
  const sheet = new Map<
    string,
    {
      team: string;
      name: string;
      starter: boolean;
      slot: unknown;
      formation: string;
    }
  >();
  for (const side of ['home', 'away']) {
    const team = id(record(data[side + '_team']).id, 't');
    const s = record(data[side]);
    if (
      team !== record(match[side + '_team']).id ||
      s.confirmed !== true ||
      s.lineup_type === 'predicted' ||
      typeof s.formation !== 'string' ||
      !s.formation ||
      list(s.starters).length !== 11
    )
      throw Error('Unconfirmed lineup');
    for (const group of ['starters', 'subs']) {
      for (const p of list(s[group])) {
        const pid = id(p.player_id, 'p');
        if (sheet.has(pid) || typeof p.name !== 'string')
          throw Error('Invalid lineup player');
        sheet.set(pid, {
          team,
          name: p.name,
          starter: group === 'starters',
          slot: group === 'starters' ? p.position_id : null,
          formation: s.formation,
        });
      }
    }
  }
  return sheet;
}
export function statRows(data: RecordData, teams: string[]) {
  const rows = new Map<string, RecordData>();
  for (const r of list(data.players)) {
    const pid = id(record(r.player).id, 'p');
    if (!teams.includes(id(r.team_id, 't')) || rows.has(pid))
      throw Error('Invalid player stat row');
    rows.set(pid, r);
  }
  return rows;
}
