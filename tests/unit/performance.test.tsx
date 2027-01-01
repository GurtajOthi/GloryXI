import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, it, expect } from 'vitest';
import { Profile } from '../../src/features/players/Profile';
afterEach(cleanup);
it('switches exposure, history and evidence without manufacturing empty measurements', () => {
  render(
    <Profile
      games={[
        {
          starter: false,
          season: '2026/2027',
          date: '2026-09-10',
          fixture: 'Blue vs Red',
          club: 'a',
          match: 'm',
          league: 'eng-1',
          stats: { minutes_played: 30, goals: 1 },
        },
      ]}
      keeper={false}
      hero="Player"
      details="Review source"
    />,
  );
  expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByText('Per 90'));
  expect(screen.getByText('3')).toBeDefined();
  fireEvent.click(screen.getByText('Matches'));
  expect(screen.getByText(/Blue vs Red/)).toBeDefined();
  fireEvent.click(screen.getByText('Evidence'));
  expect(screen.getByText('Review source')).toBeDefined();
  expect(screen.queryByText('Goalkeeping')).toBeNull();
});
it('keeps earlier spells out of current club totals', () => {
  const row = {
    starter: true,
    season: '2026/2027',
    date: '2026-10-01',
    fixture: 'Blue vs Red',
    club: 'zz-test',
    match: 'm',
    league: 'eng-1',
    stats: { minutes_played: 82, goals: 2 },
  };
  render(
    <Profile
      games={[
        row,
        {
          ...row,
          match: 'm2',
          club: 'old',
          league: 'fra-1',
          date: '2026-08-12',
          stats: { minutes_played: 64, goals: 1 },
        },
      ]}
      keeper={false}
      hero="Player"
      details="Evidence"
    />,
  );
  expect(screen.getByText('82')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'old' }));
  expect(screen.getByText('64')).toBeDefined();
});
it('separates historical totals, recent exposure and empty preceding windows', () => {
  const row = {
    starter: true,
    season: '2025/2026',
    date: '2026-03-14',
    fixture: 'Test',
    club: 'c097',
    match: 'prior',
    league: 'eng-1',
    stats: { minutes_played: 78, goals: 1 },
  };
  render(
    <Profile
      games={[
        row,
        {
          ...row,
          match: 'now',
          season: '2026/2027',
          date: '2026-12-14',
          club: 'c002',
          stats: { minutes_played: 68, goals: 0 },
        },
      ]}
      keeper={false}
      hero="Test"
      details="Test"
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: '2025/26' }));
  expect(screen.getByText('78')).toBeDefined();
  expect(screen.getByText('Burnley FC')).toBeDefined();
  fireEvent.click(screen.getByText('Seasons'));
  expect(screen.getByText(/68′ timed/)).toBeDefined();
  fireEvent.click(screen.getByText('Recent form'));
  fireEvent.change(screen.getByLabelText('Performance period'), {
    target: { value: 'preceding' },
  });
  expect(screen.getByText(/No linked appearances/)).toBeDefined();
});

it('keeps peer ranks distinct from estimates and switches both profiles together', async () => {
  const { Analysis } = await import('../../src/features/players/Analysis');
  const m = {
    raw: 0,
    adjusted: 0.2,
    rank: 25,
    numerator: 0,
    exposure: 500,
    peer: 'ST',
    n: 50,
    confidence: 'low',
    minutes: 500,
    apps: 8,
    coverage: 1,
    reason: 'limited',
    direction: 'higher',
    unit: '/90',
  };
  render(
    <Analysis
      profiles={['ST', 'LW'].map((role) => ({
        role,
        name: role,
        readiness: 'limited',
        seasons: { '2026/2027': { metrics: { goals: { ...m, peer: role } } } },
      }))}
    />,
  );
  fireEvent.click(screen.getByText(/Position percentiles/));
  expect(screen.getAllByText('P25.0')).toHaveLength(2);
  expect(screen.getByText('LW · 50 peers')).toBeTruthy();
  fireEvent.click(screen.getByText('Peers · 2025/26'));
  expect(screen.getByText(/No comparable evidence/)).toBeTruthy();
});
