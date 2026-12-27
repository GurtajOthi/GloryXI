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
  return (
    <svg className="bust" viewBox="0 0 80 74" aria-hidden="true">
      <path
        fill="#c1d3ef"
        d="M8 74 11 57Q12 53 30 47L31 41 25 32 22 22 24 12Q39 -4 55 10L58 20 55 32 49 41 50 47Q68 53 69 57L72 74Z"
      />
      <path
        fill="#506991"
        d="M25 23 22 20 24 10 31 6 30 3 48 4 57 10 58 23 52 16 42 18 30 15ZM31 40 40 45 49 40 40 51Z"
      />
      <path
        fill="currentColor"
        d="M7 74 11 56 30 47 40 55 50 47 69 56 73 74Z"
      />
      <path fill="#12294d" d="m17 74 4-22 7-4 12 11 12-11 7 4 4 22Z" />
      <path fill="currentColor" d="M48 61h7v6l-3.5 3-3.5-3Z" />
    </svg>
  );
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
