// @vitest-environment node
import { it, expect, vi, afterEach } from 'vitest';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { client, fileFor } from '../../scripts/pitch/client.mts';
import { completed } from '../../scripts/pitch/fixtures.mts';
import { statLine, statRows, lineup } from '../../scripts/pitch/measure.mts';
afterEach(() => vi.unstubAllEnvs());
it('limits attempts, respects retry delays and replays without a credential', async () => {
  const dir = await mkdtemp(tmpdir() + '/pitch-');
  const path = '/teams/t_123456';
  const secret = 'synthetic-local-token';
  vi.stubEnv('PITCH_API_KEY', secret);
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      new Response('', { status: 429, headers: { 'retry-after': '2' } }),
    )
    .mockResolvedValueOnce(Response.json({ data: { name: 'Team' } }));
  const pause = vi.fn(async () => {});
  const get = client(2, dir, fetcher, pause);
  expect(await get(path)).toEqual({ name: 'Team' });
  expect(pause).toHaveBeenCalledWith(2000);
  expect(fetcher.mock.calls[0]?.[0]).not.toContain(secret);
  expect(fetcher.mock.calls[0]?.[1]?.redirect).toBe('error');
  expect(await readFile(dir + '/' + fileFor(path), 'utf8')).not.toContain(
    secret,
  );
  await expect(get('/teams/t_654321')).rejects.toThrow('budget');
  vi.stubEnv('PITCH_API_KEY', undefined);
  expect(await client(0, dir, fetcher)(path)).toEqual({ name: 'Team' });
  await expect(get('https://example.org')).rejects.toThrow();
  expect(fetcher).toHaveBeenCalledTimes(2);
});
it('rejects future, unplayed, impossible and out-of-season matches', () => {
  const m = {
    time_utc: '2026-08-01T14:00:00Z',
    status: 'finished',
    score_home: 0,
    score_away: 0,
    home_team: { id: 't_aaaaaa' },
    away_team: { id: 't_bbbbbb' },
  };
  const ok = (change: object) =>
    completed({ ...m, ...change }, '2026/2027', Date.parse('2026-12-01'));
  expect(ok({})).toBe(true);
  for (const c of [
    { status: 'not_started' },
    { time_utc: '2026-12-12T18:00:00Z' },
    { time_utc: '2025-12-01T12:00:00Z' },
    { score_home: null },
    { score_away: -1 },
  ])
    expect(ok(c)).toBe(false);
  expect(() => lineup({ ...m, home: { confirmed: false } }, m)).toThrow();
});
it('reads inner keys and preserves unknowns', () => {
  expect(
    statLine([
      {
        stats: {
          A: { key: 'passes', stat: { value: 0, total: 3 } },
          B: { key: 'xg', stat: { value: null } },
        },
      },
    ]),
  ).toEqual({ passes: 0, passes_total: 3 });
  const row = { team_id: 't_aaaaaa', player: { id: 'p_aaaaaa' } };
  expect(() => statRows({ players: [row, row] }, [row.team_id])).toThrow();
  expect(() => statRows({ players: [row] }, [])).toThrow();
});

it('limits starter grid interpretation to reviewed formation slots', async () => {
  const { gridRole } = await import('../../scripts/pitch/measure.mts');
  expect(gridRole('4-3-3', 32)).toBe('RB');
  expect(gridRole('3-1-4-2', 72)).toBe('RM');
  expect(gridRole('3-5-2', 71)).toBeNull();
  expect(gridRole('4-2-3-1', 1)).toBeNull();
  expect(gridRole('4-2-3-1', 64)).toBeNull();
});
