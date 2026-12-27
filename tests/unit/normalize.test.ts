import { describe, expect, it } from 'vitest';
import {
  normalizePlayer,
  normalizeTotals,
  date,
} from '@/server/data/normalize';
import type { Candidate, Provider, Source } from '@/server/data/provider';
import { apply, empty, type PlayerVersion } from '@/engine/squad';
const source: Source = {
  id: 'demo',
  provider: 'Synthetic',
  url: 'https://example.invalid',
  licence: 'Test only',
  attribution: '',
  storageAllowed: true,
  publicationAllowed: false,
  retrievedAt: '2026-10-01T00:00:00Z',
  verification: 'verified',
};
const refs = new Map([
  ['demo', new Map([['7', 'local']])],
  ['second', new Map([['p99', 'local']])],
]);
const input: Candidate = {
  externalId: 7,
  fullName: ' Example Player ',
  displayName: 'Player',
  primary: 'striker',
  secondary: ['CF', 'CF'],
};
const normalize = (patch: Partial<Candidate>) =>
  normalizePlayer({ ...input, ...patch }, source, refs);
describe('provider boundary', () => {
  it('maps independent formats to one identity and accepts the Section 3 contract', async () => {
    const adapter: Provider<{ code: string; label: string }> = {
      async metadata() {
        return { ...source, id: 'second' };
      },
      async fetchPage() {
        return {
          rows: [{ code: 'p99', label: 'Example Player' }],
          nextCursor: null,
          source: await this.metadata(),
        };
      },
      extractPlayer(row) {
        return {
          externalId: row.code,
          fullName: row.label,
          displayName: 'Player',
          primary: 'ST',
          secondary: ['CF'],
        };
      },
    };
    const page = await adapter.fetchPage('squad', { club: 'c' });
    const first = normalize({}),
      other = normalizePlayer(
        adapter.extractPlayer(page.rows[0]!),
        page.source,
        refs,
      );
    expect(first.person).toEqual(other.person);
    expect(first.person.nationalities).toEqual([]);
    if (first.status !== 'normalized') throw Error('review');
    expect(first.secondary).toEqual(['CF']);
    const version: PlayerVersion = {
      ...first.person,
      versionId: 'test-v',
      season: 'Test',
      clubId: 'test',
      primary: first.primary,
      secondary: first.secondary,
      nationality: '',
      source: 'synthetic',
    };
    expect(
      apply(empty(), { type: 'ASSIGN_PLAYER', slot: 'ST', player: version })
        .assignments,
    ).toHaveLength(1);
  });
  it.each(['Defender', 'midfielder', 'Winger', 'Forward', 'unknown', null])(
    'routes %s for review',
    (primary) => expect(normalize({ primary }).status).toBe('review'),
  );
  it('does not infer roles or lose citizenships', () => {
    expect(normalize({ secondary: ['GK'] }).status).toBe('review');
    expect(
      normalize({ nationalities: ['X', 'Y', 'X'] }).person.nationalities,
    ).toEqual(['X', 'Y']);
  });
  it.each([
    { externalId: 'missing' },
    { externalId: {} },
    { fullName: ' ' },
    { born: '2026-02-29' },
    { born: '2027-01-01' },
    { nationalities: [null] },
    { secondary: 'CB' },
  ])('rejects invalid fields %s', (patch) =>
    expect(() => normalize(patch)).toThrow(),
  );
  it.each([
    { provider: '' },
    { storageAllowed: false },
    { url: 'http://example.invalid' },
    { licence: '' },
    { retrievedAt: 'invalid' },
  ])('rejects incomplete provenance %s', (patch) =>
    expect(() =>
      normalizePlayer(input, { ...source, ...patch }, refs),
    ).toThrow(),
  );
  it('preserves true zeros and missing totals', () => {
    expect(normalizeTotals({ goals: 0 })).toMatchObject({
      goals: 0,
      saves: null,
      minutes: null,
    });
    expect(date('2024-02-29')).toBe('2024-02-29');
  });
  it.each([
    { saves: -1 },
    { goals: '2' },
    { minutes: NaN },
    { starts: 2, appearances: 1 },
    { appearances: 0, minutes: 1 },
  ])('rejects impossible totals %s', (row) =>
    expect(() => normalizeTotals(row)).toThrow(),
  );
});
