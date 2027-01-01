import { useState } from 'react';
import type { PlayerRow } from './model';
import { summarize, ratios, type Game } from './performance';
import { findClub } from '@/data/clubs/catalogue';
import { ClubJersey } from '../clubs/Art';
export function Comparison({
  a,
  b,
  first,
  second,
  back,
}: {
  a: PlayerRow;
  b: PlayerRow;
  first: Game[];
  second: Game[];
  back: () => void;
}) {
  const [rate, toggle] = useState(false);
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
        {[a, b].map((p) => {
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
                {club.name} · {p.primary ?? 'Role pending'}
              </span>
            </div>
          );
        })}
      </div>
      <div className="statSwitch">
        <b>Domestic · 26/27</b>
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
        All supported domestic spells. Incomplete metrics and undefined rates
        are hidden. {mixed ? 'Different roles · shared metrics only. ' : ''}
        {[first, second].some(
          (g) => (summarize(g, 'minutes_played').value ?? 0) < 450,
        )
          ? 'Small sample · under 450 minutes.'
          : 'Compare opportunities as well as minutes.'}
      </p>
    </section>
  );
}
