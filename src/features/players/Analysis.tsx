import { useState } from 'react';
import './analysis.css';
type Measurement = {
  raw: number | null;
  adjusted: number | null;
  rank: number | null;
  exposure: number | null;
  numerator: number | null;
  peer: string;
  n: number;
  reason: string;
  coverage: number;
  confidence: string;
  apps: number;
  minutes: number;
  unit: string;
  direction: string;
};
export type Evidence = {
  name: string;
  role: string | null;
  readiness: string;
  seasons: Record<string, { metrics: Record<string, Measurement> }>;
};
const labels: Record<string, string> = {
  passing: 'Pass completion',
  longPassing: 'Long pass completion',
  stopping: 'Save percentage',
  preventionPerShot: 'Prevention per shot',
  goals: 'Goals',
  conversion: 'Shot conversion',
  onFrame: 'On target',
  shotQuality: 'xG per shot',
  nonPenaltyGoals: 'Non-penalty goals',
  progression: 'Progressive pass share',
  ground: 'Ground duels won',
  aerial: 'Aerial duels won',
  dribbling: 'Successful take-ons',
  'adv.passing.key_passes': 'Key passes',
  'adv.carrying.progressive_carries': 'Progressive carries',
  faced: 'Shots faced',
  cleanSheet: 'Clean sheets',
  prevented: 'Goals prevented',
  touches_opp_box: 'Opponent box touches',
};
const fmt = (n: number | null) => (n === null ? '—' : Number(n.toFixed(2)));
const units: Record<string, string> = {
  conversion: 'shots',
  shotQuality: 'shots',
  onFrame: 'shots',
  passing: 'passes',
  progression: 'passes',
  longPassing: 'long balls',
  ground: 'ground duels',
  aerial: 'aerial duels',
  dribbling: 'take-ons',
  stopping: 'shots faced',
  preventionPerShot: 'shots faced',
};
function Reading({ m, metric }: { m?: Measurement; metric: string }) {
  if (!m) return <div>Unavailable</div>;
  return (
    <div className="reading">
      <div className="rankLine">
        <strong>
          {m.rank === null ? 'Unranked' : 'P' + m.rank.toFixed(1)}
        </strong>
        <span>
          {m.peer} · {m.n} peers
        </span>
      </div>
      {m.rank !== null && (
        <div className="track">
          <i style={{ width: m.rank + '%' }} />
        </div>
      )}
      <div>
        {fmt(m.raw)}
        {m.raw !== null && m.unit} observed · {fmt(m.adjusted)}
        {m.adjusted !== null && m.unit} adjusted
      </div>
      <span>
        {fmt(m.numerator)} from {fmt(m.exposure)}{' '}
        {m.unit === '/90' ? 'min' : units[metric]} · {m.apps} games ·{' '}
        {Math.round(m.coverage * 100)}% coverage
      </span>
      <div
        className="certainty"
        data-warn={['very low', 'low', 'insufficient'].includes(m.confidence)}
      >
        {m.confidence} confidence
      </div>
      {m.reason !== 'peer mean regularization' && <small>{m.reason}</small>}
    </div>
  );
}
export function Analysis({
  profiles,
  prior = false,
}: {
  profiles: Evidence[];
  prior?: boolean;
}) {
  const [season, set] = useState(prior ? '2025/2026' : '2026/2027');
  const values = profiles.map((p) => p.seasons[season]?.metrics ?? {});
  const keys = [
    ...new Set([
      ...(profiles.every((p) => p.role === 'GK')
        ? ['stopping', 'preventionPerShot', 'passing']
        : profiles.every((p) => ['ST', 'CF', 'LW', 'RW'].includes(p.role ?? ''))
          ? ['goals', 'conversion', 'passing']
          : ['passing', 'touches']),
      ...values.flatMap((v) => Object.keys(v)),
    ]),
  ].filter((k) => values.some((v) => v[k]));
  return (
    <details className="peerLab">
      <summary>
        Position percentiles <span>Evidence lab</span>
      </summary>
      <div className="labContent">
        <div className="labPeriod">
          {['2026/2027', '2025/2026'].map((y) => (
            <button key={y} aria-pressed={season === y} onClick={() => set(y)}>
              Peers · {y.replace('/20', '/')}
            </button>
          ))}
        </div>
        <p>
          Full season to cutoff · all clubs. P90 means the 90th percentile of
          observed rates in that role. Different roles have different peers. No
          overall ability score.
        </p>
        <div className="readings">
          {profiles.map((p, i) => (
            <b key={i}>
              {p.name} · {p.role ?? 'Role pending'}
            </b>
          ))}
        </div>
        {!keys.length && <p>No comparable evidence for this season.</p>}
        {keys.map((k) => (
          <section key={k}>
            <h4>
              {labels[k] ?? k.replaceAll('_', ' ')}{' '}
              <span>{values.find((v) => v[k])?.[k]?.direction}</span>
            </h4>
            <div className="readings">
              {values.map((v, i) => (
                <Reading metric={k} key={i} m={v[k]} />
              ))}
            </div>
          </section>
        ))}
        <p>
          Adjusted estimates lean toward the peer mean when opportunities are
          scarce. Ranks require 20 peers, 3 games, 180 minutes, 70% coverage and
          metric-specific exposure. Lower reverses the order. Volume reflects
          tactics and opportunity.
        </p>
      </div>
    </details>
  );
}
