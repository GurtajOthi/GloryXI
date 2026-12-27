import { useId } from 'react';
import { shapes, type Formation } from './options';
import { Plus } from 'lucide-react';
function Markings() {
  const id = useId();
  return (
    <svg viewBox="0 0 720 1090" aria-hidden="true" className="grass">
      <defs>
        <pattern
          id={id + 'mow'}
          width="720"
          height="150"
          patternUnits="userSpaceOnUse"
        >
          <rect width="720" height="150" fill="var(--grass)" />
          <rect width="720" height="75" fill="#9aef75" opacity=".115" />
        </pattern>
        <radialGradient id={id + 'sun'}>
          <stop stopColor="#7cf58b" stopOpacity=".26" />
          <stop offset="1" stopColor="#002e27" stopOpacity=".36" />
        </radialGradient>
        <filter id={id + 'turf'}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".4 .65"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <rect width="720" height="1090" fill={'url(#' + id + 'mow)'} />
      <rect width="720" height="1090" fill={'url(#' + id + 'sun)'} />
      <rect
        width="720"
        height="1090"
        filter={'url(#' + id + 'turf)'}
        opacity=".42"
        style={{ mixBlendMode: 'overlay' }}
      />
      <g stroke="#d4ffe4" strokeWidth="2.6" opacity=".67" fill="none">
        <rect x="20" y="20" width="680" height="1050" />
        <path d="M20 545H700" />
        <circle cx="360" cy="545" r="91.5" />
        <circle cx="360" cy="545" r="4" fill="white" />
        {[0, 180].map((angle) => (
          <g key={angle} transform={'rotate(' + angle + ' 360 545)'}>
            <path d="M158.4 20v165h403.2V20M268.4 20v55h183.2V20M287 185a91.5 91.5 0 0 0 146 0M20 34a14 14 0 0 0 14-14M686 20a14 14 0 0 0 14 14M323 20V5h74v15" />
            <circle cx="360" cy="130" r="4" fill="white" />
          </g>
        ))}
      </g>
    </svg>
  );
}
export function Pitch({ formation }: { formation: Formation }) {
  const rows = [...shapes[formation], 'GK'];
  let index = 0;
  return (
    <div
      className="pitch"
      role="img"
      aria-label={formation + ' formation preview, 11 empty positions'}
    >
      <Markings />
      {rows.flatMap((row, r) => {
        const roles = row.split(' ');
        return roles.map((role, i) => {
          const y =
            11 +
            (73 * r) / (rows.length - 1) +
            (role === 'CDM' && roles.length > 2
              ? 5
              : role === 'LW' || role === 'RW'
                ? 4
                : 0);
          const spread = [0, 0, 17, 27, 21, 16][roles.length] ?? 0;
          const x =
            50 + (i - (roles.length - 1) / 2) * spread * (0.78 + 0.0025 * y);
          return (
            <span
              className="position"
              key={index++}
              style={{ left: x + '%', top: y + '%' }}
            >
              <i>
                <Plus strokeWidth={2.4} />
              </i>
              <b>{role}</b>
            </span>
          );
        });
      })}
    </div>
  );
}
