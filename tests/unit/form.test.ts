import { it, expect } from 'vitest';
import {
  selectWindow,
  teamWindow,
  evidence,
  currentSeason,
  priorSeason,
} from '../../src/features/players/form';
import { resolver } from '../../scripts/prior/identity.mts';
import { historicalClub } from '../../scripts/prior/plan.mts';
const games = Array.from({ length: 12 }, (_, i) => ({
  match: String(i),
  date: '2026-12-' + String(i + 1).padStart(2, '0'),
  league: i < 7 ? 'eng-1' : 'ita-1',
  club: i < 7 ? 'c002' : 'c042',
  season: currentSeason,
  stats: { minutes_played: 10, goals: 0 },
  fixture: 'test',
  starter: false,
}));
it('uses permanent links with spelling corroboration and rejects collisions', () => {
  const one = { id: '1', name: 'André', identity: true, pitch: 'p_000001' };
  const link = resolver([one], []);
  expect(link.identify('p_000001', 'Andre')).toBe(one);
  expect(link.identify('p_000002', 'André')).toBeUndefined();
  expect(link.identify('p_000001', 'Other')).toBeUndefined();
  expect(() => resolver([one, { ...one, id: '2' }], [])).toThrow();
  expect(historicalClub('Burnley')?.id).toBe('c097');
  expect(historicalClub('Coventry City')).toBeUndefined();
});
it('splits appearances without overlap and never reads future results', () => {
  for (const n of [3, 5, 10] as const)
    expect(
      selectWindow(games, `last${n}`, '2026-12-10').map((g) => g.match),
    ).toEqual(
      games
        .slice(10 - n, 10)
        .reverse()
        .map((g) => g.match),
    );
  expect(selectWindow(games, 'before')).toEqual(games.slice(0, 7).reverse());
  expect(selectWindow(games, 'preceding')).toEqual(games.slice(2, 7).reverse());
  expect(() => selectWindow([...games, ...games], 'last5')).toThrow();
  expect(() => selectWindow(games, 'days30', '2026-02-30')).toThrow();
});
it('keeps earlier season evidence separate and represents absences as unknown', () => {
  const prior = { ...games[0]!, season: priorSeason, date: '2026-05-10' };
  expect(selectWindow([prior], 'prior')).toEqual([prior]);
  expect(selectWindow([prior], 'current')).toEqual([]);
  expect(selectWindow([prior], 'last3')).toEqual([prior]);
  expect(
    teamWindow([games[9]!], games, 'c042', '2026-12-12').map(
      (x) => !!x.appearance,
    ),
  ).toEqual([false, false, true, false, false]);
  expect(evidence([]).sample).toBe('No evidence');
});
it('uses exact calendar boundaries and metric-specific minutes', () => {
  for (const n of [30, 60, 90] as const) {
    const end = Date.parse('2027-01-01');
    const data = [n, n - 1].map((d, i) => ({
      ...games[i]!,
      date: new Date(end - d * 86400000).toISOString().slice(0, 10),
    }));
    expect(selectWindow(data, `days${n}`)).toEqual([data[1]]);
  }
  const sample = evidence([
    { ...games[0]!, stats: { minutes_played: 10, verifiedSaves: 1, faced: 2 } },
    games[1]!,
  ]);
  expect(sample.sample).toBe('Limited minutes');
  expect(sample.metrics.saveRate).toMatchObject({
    minutes: 10,
    value: 50,
    complete: false,
    opportunities: 2,
  });
  expect(sample.metrics.goals?.value).toBe(0);
  expect(sample.metrics.assists?.value).toBeNull();
});
it('rejects cross-season sums while keeping different clubs in one recent window', async () => {
  const { calculate } = await import('../../scripts/season/rules.mts');
  const old = { ...games[0]!, date: '2026-05-10', season: priorSeason };
  const latest = games.at(-1)!;
  expect(() => calculate([latest, old])).toThrow();
  expect(selectWindow([old, latest], 'last5')).toEqual([latest, old]);
  expect(selectWindow([old, latest], 'days90')).toEqual([latest]);
  expect(selectWindow([old, latest], 'last5', '2026-11-01')).toEqual([old]);
});
it('treats unverified clocks as incomplete exposure even with a real goal', () => {
  const g = { ...games[0]!, stats: { goals: 1 } };
  const w = evidence([g]);
  expect(w.sample).toBe('Partial exposure');
  expect(w.metrics.goals).toMatchObject({ value: 1, per90: null });
});
it('requires the known provider key before using transcribed names', () => {
  const p = {
    id: '1',
    name: 'Jo',
    full: 'José Maria Silva',
    identity: true,
    pitch: 'p_000001',
    aliases: ['José Silva'],
  };
  const links = resolver([p], []);
  expect(links.identify('p_000001', 'Jose Silva')).toBe(p);
  expect(links.identify('p_000001', 'José Ramos')).toBeUndefined();
  expect(links.identify('p_000002', 'Jose Silva')).toBeUndefined();
});
it('limits a ratified early finish to the reviewed clubs, day and result', async () => {
  const { ratifiedEnd } = await import('../../scripts/prior/plan.mts');
  expect(ratifiedEnd('2026-05-17', ['c110', 'c096'], 0, 0)).toBe(22);
  expect(ratifiedEnd('2026-05-16', ['c110', 'c096'], 0, 0)).toBeUndefined();
  expect(() => ratifiedEnd('2026-05-17', ['c110', 'c096'], 1, 0)).toThrow();
});
