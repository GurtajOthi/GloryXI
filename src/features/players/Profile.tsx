import { Analysis, type Evidence } from './Analysis';
import { useState, type ReactNode } from 'react';
import { recent, summarize, ratios, type Game } from './performance';
import { Timeline, Trend, WindowPicker, matchClub } from './Trend';
import { selectWindow, type WindowKey, observedDay } from './form';
import './profile.css';
const sections: Record<string, Record<string, string>> = {
  Overview: {
    goals: 'Goals',
    assists: 'Assists',
    passing: 'Pass accuracy',
    touches: 'Touches',
    recoveries: 'Recoveries',
    yellow: 'Yellow cards',
    red: 'Red cards',
  },
  Attacking: {
    total_shots: 'Shots',
    accuracy: 'Shot accuracy',
    conversion: 'Conversion',
    expected_goals: 'Expected goals',
    aboveExpected: 'Goals above xG',
    xgPerShot: 'xG per shot',
    expected_assists: 'Expected assists',
    'adv.creation.sca': 'Shot-creating actions',
    nonPenaltyGoals: 'Non-penalty goals',
  },
  Passing: {
    passing: 'Pass accuracy',
    accurate_passes: 'Completed',
    accurate_passes_total: 'Attempted',
    longAccuracy: 'Long accuracy',
    'adv.passing.progressive_passes': 'Progressive',
    'adv.passing.key_passes': 'Key passes',
    passes_into_final_third: 'Into final third',
    'adv.passing.through_balls': 'Through balls',
  },
  Dribbling: {
    takeOns: 'Dribble success',
    dribbles_succeeded: 'Successful dribbles',
    'adv.carrying.carries': 'Carries',
    'adv.carrying.progressive_carries': 'Progressive carries',
    'adv.carrying.miscontrols': 'Miscontrols',
    dispossessed: 'Dispossessed',
  },
  Defending: {
    'matchstats.headers.tackles': 'Tackles',
    interceptions: 'Interceptions',
    clearances: 'Clearances',
    shot_blocks: 'Shot blocks',
    recoveries: 'Recoveries',
    fouls: 'Fouls',
  },
  Physical: {
    ground: 'Ground success',
    ground_duels_won: 'Ground duels won',
    aerial: 'Aerial success',
    aerials_won: 'Aerials won',
    duel_won: 'Duels won',
  },
  Goalkeeping: {
    saves: 'Saves',
    saveRate: 'Save rate',
    faced: 'Matched shots faced',
    goals_conceded: 'Conceded',
    cleanSheet: 'Full clean sheets',
    prevented: 'Goals prevented',
    keeper_high_claim: 'High claims',
    punches: 'Punches',
    keeper_sweeper: 'Sweeps',
  },
};
const fmt = (n: number | null) =>
  n === null ? '—' : n.toLocaleString('en', { maximumFractionDigits: 2 });
export function Profile(props: {
  evidence?: Evidence | undefined;
  games: Game[];
  keeper: boolean;
  hero: ReactNode;
  details: ReactNode;
}) {
  const [mode, setMode] = useState<WindowKey | 'compare' | 'form'>(
    props.games.some((g) => g.season === '2026/2027') ? 'current' : 'prior',
  );
  const [period, change] = useState<WindowKey>('last5');
  const all = props.games;
  const scope = (key: WindowKey) => selectWindow(all, key, observedDay);
  const games = scope(
    mode === 'compare' ? 'current' : mode === 'form' ? period : mode,
  );
  return (
    <section className="statProfile">
      <div className="statHero">{props.hero}</div>
      {props.evidence && (
        <Analysis
          profiles={[props.evidence]}
          prior={!props.games.some((g) => g.season === '2026/2027')}
        />
      )}
      <nav className="seasonTabs" aria-label="Season views">
        {(['current', 'prior', 'compare', 'form'] as const).map((k, i) => (
          <button key={k} aria-pressed={mode === k} onClick={() => setMode(k)}>
            {['2026/27', '2025/26', 'Seasons', 'Recent form'][i]}
          </button>
        ))}
      </nav>
      {mode === 'compare' ? (
        <Trend
          a={scope('prior')}
          b={scope('current')}
          labels={['2025/26', '2026/27']}
          keeper={props.keeper}
        />
      ) : (
        <>
          {mode === 'form' && (
            <>
              <div className="windowBar">
                <span>Appearances through 1 Jan 2027</span>
                <WindowPicker value={period} change={change} />
              </div>
              {games.length > 0 && (
                <Timeline games={games} keeper={props.keeper} />
              )}
              {period === 'last5' && (
                <details className="split">
                  <summary>Compare last five with previous five</summary>
                  <Trend
                    a={scope('preceding')}
                    b={games}
                    keeper={props.keeper}
                    labels={['Previous 5', 'Last 5']}
                  />
                </details>
              )}
            </>
          )}
          {games.length ? (
            <PeriodStats
              combine={mode === 'form'}
              key={mode + period}
              {...props}
              games={games}
            />
          ) : (
            <p className="periodNote">
              No linked appearances for this period. Absence or unsupported
              competition history does not indicate poor form.
            </p>
          )}
        </>
      )}
    </section>
  );
}
function PeriodStats({
  games: appearances,
  combine,
  keeper,
  details,
}: {
  combine: boolean;
  games: Game[];
  keeper: boolean;
  details: ReactNode;
}) {
  const [tab, choose] = useState('Overview'),
    [rate, toggle] = useState(false);
  const clubs = [
    ...new Set(recent(appearances, appearances.length).map((g) => g.club)),
  ];
  const [selected, select] = useState(
    combine && clubs.length > 1 ? 'all' : clubs[0],
  );
  const games = appearances.filter(
    (g) => selected === 'all' || selected === g.club || selected === g.league,
  );
  const competitions = [...new Set(appearances.map((g) => g.league))];
  const exposure = summarize(games, 'minutes_played');
  const minutes = exposure.complete ? exposure.value : null;
  const history = recent(games, games.length);
  const keys = Object.keys(sections).filter((k) =>
    keeper ? !['Dribbling', 'Attacking'].includes(k) : k !== 'Goalkeeping',
  );
  const metrics =
    keeper && tab === 'Overview'
      ? {
          saves: 'Saves',
          goals_conceded: 'Conceded',
          passing: 'Pass accuracy',
          cleanSheet: 'Full clean sheets',
          yellow: 'Yellow cards',
          red: 'Red cards',
        }
      : (sections[tab] ?? {});
  return (
    <section>
      {minutes != null && minutes < 450 && (
        <p className="periodNote">Limited sample · {minutes} minutes</p>
      )}
      {clubs.length > 0 && (
        <div className="statSwitch spell">
          <b>Match club</b>
          {[
            ...clubs,
            ...(clubs.length > 1 ? ['all', ...competitions] : []),
          ].map((id) => (
            <button
              key={id}
              aria-pressed={id === selected}
              onClick={() => select(id)}
            >
              {id === 'all' ? 'Combined' : matchClub(id)}
            </button>
          ))}
        </div>
      )}
      <div className="statTotals">
        {[
          [games.length, 'Apps'],
          [games.filter((g) => g.starter).length, 'Starts'],
          [fmt(minutes), 'Minutes'],
          [games.length - games.filter((g) => g.starter).length, 'Sub apps'],
        ].map(([v, k]) => (
          <div key={k}>
            <strong className="display">{v}</strong>
            {k}
          </div>
        ))}
      </div>
      <div className="statBody">
        {games.some((g) => g.flags?.length) && (
          <p>
            Review flags ·{' '}
            {[...new Set(games.flatMap((g) => g.flags ?? []))].join(' · ')}
          </p>
        )}
        {games.some((g) => g.source?.total_shots) && (
          <p>
            {games.filter((g) => g.source?.total_shots).length} zero-shot games
            inferred from reconciled events.
          </p>
        )}
        {!exposure.complete && (
          <p>
            Minutes under review · {exposure.count}/{games.length} appearances
            timed. Full exposure withheld.
          </p>
        )}
        <nav aria-label="Player performance">
          {[...keys, 'Matches', 'Evidence'].map((k) => (
            <button key={k} aria-pressed={tab === k} onClick={() => choose(k)}>
              {k}
            </button>
          ))}
        </nav>
        {tab === 'Evidence' ? (
          details
        ) : tab === 'Matches' ? (
          history.map((g) => (
            <details key={g.match}>
              <summary>
                {g.date.slice(5)} · {g.fixture} ·{' '}
                {fmt(g.stats.minutes_played ?? null)}′
              </summary>
              <p>
                {g.starter ? 'Starter' : 'Substitute'} · {g.date}
              </p>
              {Object.entries({
                ...sections.Overview,
                ...sections.Passing,
                ...(keeper ? sections.Goalkeeping : sections.Attacking),
                ...sections.Defending,
                ...sections.Physical,
                ...sections.Dribbling,
              }).map(([k, label]) => {
                const n = summarize([g], k).value;
                return n === null ? null : (
                  <div className="statRow" key={k}>
                    {label}
                    <b>
                      {fmt(n)}
                      {ratios[k] && k !== 'xgPerShot' ? '%' : ''}
                    </b>
                  </div>
                );
              })}
            </details>
          ))
        ) : (
          <>
            {tab === 'Overview' && (
              <div className="formStrip">
                <b>Last five · minutes played</b>
                <div>
                  {recent(games)
                    .reverse()
                    .map((g) => (
                      <span key={g.match} title={g.fixture}>
                        {fmt(g.stats.minutes_played ?? null)}′
                        <i
                          style={{
                            width:
                              Math.min(
                                100,
                                (100 * (g.stats.minutes_played ?? 0)) / 90,
                              ) + '%',
                          }}
                        />
                        {g.date.slice(5)}
                      </span>
                    ))}
                </div>
              </div>
            )}
            <div className="statSwitch">
              <b>
                {minutes === null
                  ? 'Unknown exposure'
                  : minutes < 180
                    ? 'Tiny sample'
                    : minutes < 450
                      ? 'Small sample'
                      : minutes < 900
                        ? 'Limited sample'
                        : '900+ minutes'}
              </b>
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
            {Object.entries(metrics).map(([k, label]) => {
              const m = summarize(games, k),
                pct = ratios[k] && k !== 'xgPerShot';
              const value =
                rate && !ratios[k] ? (m.complete ? m.per90 : null) : m.value;
              return (
                <div key={k} className="statRow">
                  <span>{label}</span>
                  <small>
                    {m.count}/{games.length} apps
                    {m.opportunities !== null && m.count > 0
                      ? ' · ' + m.opportunities + ' attempts'
                      : !m.complete && m.minutes != null
                        ? ' · ' + m.minutes + ' min'
                        : ''}
                  </small>
                  <b>
                    {fmt(value)}
                    {pct && value !== null ? '%' : ''}
                  </b>
                </div>
              );
            })}
            <p>
              Each row covers only the appearances shown. A dash means missing
              data or no denominator. Per 90 requires full coverage. Percentages
              use matched attempts.
            </p>
            {tab === 'Physical' && (
              <p>
                Duels measure outcomes. Comparable speed and stamina tracking is
                unavailable.
              </p>
            )}
          </>
        )}
        <p>PitchAPI · Domestic league · 1 Jan 2027 · Private season</p>
      </div>
    </section>
  );
}
