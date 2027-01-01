import { validateInputs } from '../../scripts/review/evidence.mts';
import { it, expect } from 'vitest';
import { match, shortage } from '../../scripts/review/audit.mts';
import { classify, supports, preview } from '@/features/players/compatibility';
import { precise, assess } from '../../scripts/review/positions.mts';
import {
  confirm,
  link,
  providerAudit,
} from '../../scripts/review/evidence.mts';
import type { Modern, Sheet, Squad } from '../../scripts/squads/policy.mts';
import type { Position } from '@/engine/formations';
it('keeps emergency and unrelated moves out and preserves direction', () => {
  const midfielder = { primary: 'CDM' as const, secondary: ['CB' as const] };
  expect(classify(midfielder, 'CB')).toBe('secondary');
  expect(classify(midfielder, 'CM')).toBe('compatible');
  expect(classify({ ...midfielder, primary: 'CM' }, 'CDM')).toBe('emergency');
  expect(supports(midfielder, 'CM')).toBe(false);
  expect(
    supports(midfielder, 'CM', 'compatible', {
      ...preview,
      holdingToCentre: false,
    }),
  ).toBe(false);
  expect(supports(midfielder, 'CM', 'compatible')).toBe(true);
  expect(supports(midfielder, 'CB', 'natural')).toBe(false);
  expect(
    supports({ ...midfielder, secondary: ['LW'] }, 'LM', 'compatible'),
  ).toBe(false);
  expect(classify({ primary: 'GK', secondary: ['CF'] }, 'CF')).toBe(
    'incompatible',
  );
  expect(classify({ ...midfielder, secondary: ['GK'] }, 'GK')).toBe(
    'incompatible',
  );
});
it('detects exchangeable gaps and never fills two slots with one identity', () => {
  const pool = new Map<Position, string[]>([
    ['CM', ['one', 'one']],
    ['CAM', ['one']],
  ]);
  expect(shortage(['CM', 'CAM'], pool)).toEqual({
    gaps: ['CAM'],
    forced: [],
    possible: ['CM', 'CAM'],
  });
  expect(shortage(['CM', 'CM'], pool).forced).toEqual(['CM']);
  pool.get('CM')!.push('two');
  expect(match(['CM', 'CAM'], pool).taken.size).toBe(2);
});
it('rejects reused or ambiguous identifiers and preserves dated matches at earlier clubs', () => {
  const d = { person: 'Q1', bio: 'https://example.org/1', dob: '2000-03-03' };
  expect(confirm(d, { a: ['Q1', null, d.dob, null] }, new Set())).toBe(true);
  expect(confirm(d, { a: ['Q1', null, d.dob, null] }, new Set(['Q1']))).toBe(
    false,
  );
  expect(
    confirm(
      d,
      { a: ['Q1', null, d.dob, null], b: ['Q2', null, d.dob, null] },
      new Set(),
    ),
  ).toBe(false);
  const entry = {
    code: 'A',
    player: 'p_012345',
    number: 7,
    day: '2026-08-08',
  } as Sheet;
  const p = { pitch: null, number: 8 } as Modern;
  expect(() => link(p, 'A', entry.player, [entry])).toThrow();
  const raw = [
    { code: 'A', unmatched: [entry], players: [{ season: '2026-27' }] },
  ] as Squad[];
  const updated = [
    {
      code: 'B',
      players: [{ pitch: entry.player, latestSheet: '2026-12-10' }],
    },
  ] as Squad[];
  expect(providerAudit(raw, updated, [entry])[0]?.status).toBe(
    'earlier other club',
  );
});
it('requires precise evidence and repeated deployment for extra roles', () => {
  expect(precise('Mittelfeld')).toBeUndefined();
  expect(precise('Centrale verdediger')).toBe('CB');
  const p = {
    roleStarts: [{ day: '2026-11-02', role: 'LM' }],
    review: [],
    sources: [],
    secondary: [],
    member: true,
    primary: 'LW',
  } as unknown as Modern;
  const evidence = [
    {
      label: 'linkes Mittelfeld',
      url: 'https://example.org/1',
      at: '',
      revision: '',
    },
  ];
  assess(p, evidence, {});
  expect(p.secondary).toEqual([]);
  p.roleStarts.push({ day: '2026-12-10', role: 'LM', match: 'second' });
  assess(p, evidence, {});
  expect(p.secondary).toEqual(['LM']);
});

it('rejects missing evidence files and stale queue keys before touching the database', () => {
  const base = [
    { code: 'X', players: [{ member: true, external: 'Q1', primary: null }] },
  ] as unknown as Squad[];
  expect(() => validateInputs(base, {}, () => false)).toThrow(/Incomplete/);
  expect(() => validateInputs(base, { 'X|stranger': {} }, () => true)).toThrow(
    /Stale/,
  );
  expect(() => validateInputs(base, {}, () => true)).not.toThrow();
});
