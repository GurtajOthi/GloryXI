import { Analysis, type Evidence } from './Analysis';
import { selectWindow, type WindowKey } from './form';
import { WindowPicker, matchClub } from './Trend';
import { competitions } from '@/data/clubs/leagues';
import { useState } from 'react';
import type { PlayerRow } from './model';
import { summarize, ratios, type Game } from './performance';
import { findClub } from '@/data/clubs/catalogue';
import { ClubJersey } from '../clubs/Art';
export function Comparison({
  a,
  b,
  first: left,
  second: right,
  back,
  evidence,
}: {
  a: PlayerRow;
  b: PlayerRow;
  first: Game[];
  second: Game[];
  evidence?: (Evidence | undefined)[];
  back: () => void;
}) {
  const [rate, toggle] = useState(false);
  const [period, setPeriod] = useState<WindowKey>('current');
  const [clubs, changeClubs] = useState(['', '']);
  const scopes = [left, right].map((g) => selectWindow(g, period));
  const [first = [], second = []] = scopes.map((games, i) =>
    games.filter((g) => !clubs[i] || clubs[i] === g.club),
  );
  const both = a.primary === 'GK' && b.primary === 'GK';
  const mixed = (a.primary === 'GK') !== (b.primary === 'GK');
  const metrics: Record<string, string> = {
    ...(mixed
      ? {}
      : both
        ? {
            saves: 'Saves',
            goals_conceded: 'Conceded',
            keeper_high_claim: 'High claims',
            saveRate: 'Save rate',
          }
        : {
            goals: 'Goals',
            expected_goals: 'xG',
            expected_assists: 'xA',
            conversion: 'Conversion',
            takeOns: 'Take-ons',
            ground: 'Ground duels',
            defensive_actions: 'Defensive actions',
            assists: 'Assists',
            total_shots: 'Shots',
            interceptions: 'Interceptions',
            clearances: 'Clearances',
          }),
    passing: 'Pass accuracy',
    accurate_passes: 'Passes completed',
    touches: 'Touches',
    recoveries: 'Recoveries',
  };
  return (
    <section className="duo">
      <div className="compareButtons">
        <button onClick={back}>← Profile</button>
      </div>
      <h2 className="display" id="person">
        Player comparison
      </h2>
      <div className="duoTop">
        {[a, b].map((p, i) => {
          const club = findClub(p.clubId)!;
          return (
            <div key={p.id}>
              <ClubJersey
                club={club}
                back
                size={132}
                surname={p.short}
                number={p.number ?? undefined}
              />
              <strong className="display">{p.name}</strong>
              <span>
                {club.name} ·{' '}
                {competitions.find((c) => c.id === club.leagueId)?.name} ·{' '}
                {p.primary ?? 'Role pending'}
              </span>
              <select
                aria-label={p.name + ' match club'}
                className="period"
                value={clubs[i]}
                onChange={(e) =>
                  changeClubs(
                    clubs.map((v, j) => (i === j ? e.target.value : v)),
                  )
                }
              >
                <option value="">
                  {scopes[i]?.length ? 'All spells' : 'No evidence'}
                </option>
                {[...new Set(scopes[i]?.map((g) => g.club))].map((id) => (
                  <option key={id} value={id}>
                    {matchClub(id)}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
      {evidence?.[0] && evidence[1] && (
        <Analysis profiles={[evidence[0], evidence[1]]} />
      )}
      <div className="statSwitch">
        <WindowPicker
          value={period}
          change={(k) => {
            setPeriod(k);
            changeClubs(['', '']);
          }}
        />
        {['Totals', 'Per 90'].map((k, i) => (
          <button
            key={k}
            aria-pressed={rate === !!i}
            onClick={() => toggle(!!i)}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="duoRow">
        {first.length}
        <span>Appearances</span>
        {second.length}
      </div>
      {Object.entries({ minutes_played: 'Minutes', ...metrics }).map(
        ([key, label]) => {
          const cells = [first, second].map((games, i) => {
            const m = summarize(games, key),
              pct = !!ratios[key];
            const v = !m.complete
              ? null
              : rate && !pct && key !== 'minutes_played'
                ? m.per90
                : m.value;
            return (
              <div key={i}>
                {v == null
                  ? '—'
                  : v.toLocaleString('en', { maximumFractionDigits: 2 }) +
                    (pct ? '%' : '')}
                <small>
                  {m.count}/{games.length} games
                  {m.opportunities != null
                    ? ' · ' + m.opportunities + ' opp.'
                    : ''}
                </small>
              </div>
            );
          });
          return (
            <div key={key} className="duoRow">
              {cells[0]}
              <span>{label}</span>
              {cells[1]}
            </div>
          );
        },
      )}
      <p>
        Current shirts and roles · domestic matches in the selected period.
        Incomplete metrics and undefined rates are hidden.{' '}
        {mixed ? 'Different roles · shared metrics only. ' : ''}
        {[first, second].some(
          (g) => (summarize(g, 'minutes_played').value ?? 0) < 450,
        )
          ? 'Small sample · under 450 minutes.'
          : 'Compare opportunities as well as minutes.'}
      </p>
    </section>
  );
}
