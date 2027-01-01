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
