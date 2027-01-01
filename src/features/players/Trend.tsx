import { ratios, summarize, type Game } from './performance';
import { windows, type WindowKey, evidence } from './form';
import { findClub, relegated } from '@/data/clubs/catalogue';
export const matchClub = (id: string) =>
  findClub(id)?.name ?? relegated.find((c) => c.id === id)?.sourceName ?? id;
export function WindowPicker({
  value,
  change,
}: {
  value: WindowKey;
  change: (v: WindowKey) => void;
}) {
  return (
    <select
      aria-label="Performance period"
      className="period"
      value={value}
      onChange={(e) => change(e.target.value as WindowKey)}
    >
      {Object.entries(windows).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </select>
  );
}
const num = (x: number | null | undefined) =>
  x == null ? '—' : x.toLocaleString('en', { maximumFractionDigits: 2 });
export function Trend({
  a,
  b,
  labels,
  keeper,
}: {
  a: Game[];
  b: Game[];
  labels: [string, string];
  keeper: boolean;
}) {
  const metrics = {
    ...(keeper
      ? {
          saves: 'Saves',
          saveRate: 'Save rate',
          prevented: 'Goals prevented',
          goals_conceded: 'Conceded',
        }
      : {
          goals: 'Goals',
          expected_goals: 'xG',
          assists: 'Assists',
          expected_assists: 'xA',
          conversion: 'Conversion',
          'adv.passing.key_passes': 'Key passes',
          takeOns: 'Take-ons',
          defensive_actions: 'Defensive actions',
          ground: 'Ground duels',
          aerial: 'Aerial duels',
        }),
    passing: 'Passing',
  };
  const groups = [a, b];
  return (
    <section className="trend">
      <div className="duoRow">
        <strong>{labels[0]}</strong>
        <span>Per 90 / rates</span>
        <strong>{labels[1]}</strong>
      </div>
      <div className="trendSamples">
        {groups.map((g, i) => {
          const e = evidence(g, []);
          return (
            <div key={i}>
              <b>
                {g.length} apps · {e.minutes}′ timed
              </b>
              <small>{e.sample}</small>
              <small>
                {[...new Set(g.map((x) => matchClub(x.club)))].join(' · ')}
              </small>
            </div>
          );
        })}
      </div>
      {Object.entries(metrics).map(([key, title]) => {
        const pair = groups.map((g) => summarize(g, key));
        const values = pair.map((m) =>
          !m.complete ? null : ratios[key] ? m.value : m.per90,
        );
        const max = ratios[key]
          ? 100
          : Math.max(...values.map((v) => Math.abs(v ?? 0)));
        const cells = values.map((v, i) => (
          <div key={i}>
            {num(v)}
            {v != null && ratios[key] ? '%' : ''}
            <small>
              {pair[i]!.count}/{groups[i]!.length} games
              {pair[i]!.opportunities != null
                ? ' · ' + pair[i]!.opportunities + ' opp.'
                : ''}
            </small>
            {v != null && v >= 0 && max > 0 && key !== 'prevented' && (
              <i style={{ width: (100 * v) / max + '%' }} />
            )}
          </div>
        ));
        return (
          <div key={key} className="duoRow">
            {cells[0]}
            <span>{title}</span>
            {cells[1]}
          </div>
        );
      })}
      <p>
        Each row shares a scale. Percentages use 0–100. Incomplete metrics and
        undefined rates are hidden. Small samples can swing sharply.
      </p>
    </section>
  );
}
export function Timeline({
  games,
  keeper,
}: {
  games: Game[];
  keeper: boolean;
}) {
  return (
    <div className="recentLog">
      <div>
        <b>Date</b>
        <b>Min</b>
        {(keeper
          ? ['Saves', 'Faced', 'Save %']
          : ['Goals', 'xG', 'Assists']
        ).map((k) => (
          <b key={k}>{k}</b>
        ))}
      </div>
      {games.map((g) => (
        <div key={g.match} title={g.fixture}>
          <time>{g.date.slice(2)}</time>
          <span>{num(g.stats.minutes_played)}</span>
          {(keeper
            ? ['saves', 'faced', 'saveRate']
            : ['goals', 'expected_goals', 'assists']
          ).map((k) => (
            <span key={k}>{num(summarize([g], k).value)}</span>
          ))}
        </div>
      ))}
    </div>
  );
}
