import { Silhouette } from '@/components/Silhouette';
import type { PlayerVersion, PositionEligibility } from '@/engine/squad';
import type { CSSProperties } from 'react';
const tiers = [
  [95, 'All-Time Great', '#ffce54'],
  [90, 'World Class', '#ffe1a0'],
  [85, 'Elite', '#75adff'],
  [80, 'Excellent', '#56e5c8'],
  [75, 'Strong', '#d7e6fc'],
  [70, 'Reliable', '#9eb5d0'],
  [0, 'Underdog', '#8096ac'],
] as const;
function Bust({ player: p }: { player: PlayerVersion }) {
  if (p.portrait)
    return (
      <span
        className="bust"
        style={{ backgroundImage: 'url(' + JSON.stringify(p.portrait) + ')' }}
      />
    );
  return <Silhouette />;
}
export function Card({
  player: p,
  ratings,
  role,
  variant = 'compact',
  fit,
}: {
  player: PlayerVersion;
  ratings: boolean;
  role?: string;
  variant?: 'compact' | 'selection' | 'expanded';
  fit?: PositionEligibility;
}) {
  const rating = ratings ? p.rating : undefined;
  const tier =
    rating === undefined ? undefined : tiers.find((t) => rating >= t[0]);
  const compact = variant === 'compact';
  const attributes = Object.entries(p.attributes ?? {}).filter(
    ([, n]) => typeof n === 'number',
  );
  return (
    <span
      className={'player ' + variant}
      style={{ '--trim': tier?.[2] ?? '#bdd3ed' } as CSSProperties}
    >
      <span className="badge">
        <span className="kit">
          {rating !== undefined && <strong>{rating}</strong>}
          {role ?? p.primary}
        </span>
        <Bust player={p} />
        <span className="nation">
          {p.nationality.slice(0, 3).toUpperCase()}
        </span>
        <span className="surname">
          {p.displayName.length > 10
            ? p.displayName.split(' ').at(-1)
            : p.displayName}
        </span>
      </span>
      {!compact && (
        <span className="bio">
          <strong>{p.fullName}</strong>
          <span>
            {p.nationality} · {p.club ?? p.clubId} · {p.season}
          </span>
          <span>
            {[p.primary, ...p.secondary].join(' / ')} {fit && ' · ' + fit}
          </span>
          {variant === 'expanded' && tier && (
            <span className="quality">{tier[1]}</span>
          )}
          {ratings &&
            attributes
              .slice(0, variant === 'expanded' ? undefined : 3)
              .map(([k, v]) => (
                <span key={k}>
                  {k} · {v}
                </span>
              ))}
          {variant === 'expanded' &&
            Object.entries(p.statistics ?? {}).map(([k, v]) => (
              <span key={k}>
                {k} · {v}
              </span>
            ))}
          {p.source === 'synthetic' && <small>Fictional test player</small>}
        </span>
      )}
    </span>
  );
}
