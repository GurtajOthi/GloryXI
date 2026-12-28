'use client';
import { useId, useState, type ReactNode } from 'react';
import { Silhouette } from '@/components/Silhouette';
import Image from 'next/image';
import type { Club } from '@/data/clubs/catalogue';
import { resolveArt, type Asset, type Usage } from './assets';
type Props = { club: Club; size?: number };
const body =
  'M76 11 Q100 18 124 11 L156 22 Q164 24 169 32 L194 71 L165 88 L155 72 Q150 116 157 181 Q101 193 43 181 Q50 113 45 72 L35 88 L6 71 L31 32 Q36 24 44 22 Z';
const motifs: Record<string, string> = {
  stripes: 'M56 10h17v182H56zM91 10h18v182H91zM127 10h17v182h-17z',
  central: 'M88 0h24v200H88z',
  sash: 'M150 0h30L45 187H15z',
  halves: 'M100 0H200V200H100z',
  diagonal: 'M0 180L200 0v200H0z',
  band: 'M0 76h200v29H0z',
  cross: 'M88 0h24v200H88z M0 65h200v21H0z',
  hoops: 'M0 38H200v19H0zM0 77H200v19H0zM0 116H200v19H0zM0 155H200v19H0z',
  pinstripes:
    'M58 0h2v190h-2zM78 0h2v190h-2zM99 0h2v190h-2zM120 0h2v190h-2zM140 0h2v190h-2z',
};
export function ClubJersey({
  club: c,
  size = 144,
  back = false,
  number,
  surname,
  showCode = true,
  colours = {},
}: Props & {
  back?: boolean;
  number?: number;
  surname?: string;
  showCode?: boolean;
  colours?: Partial<
    Record<'body' | 'sleeve' | 'stripe' | 'collar' | 'trim', string>
  >;
}) {
  const id = useId();
  const {
    body: base = c.primary,
    stripe = c.secondary,
    sleeve = c.pattern === 'sleeves' ? c.secondary : base,
    trim = c.accent,
    collar = c.secondary,
  } = colours;
  const label = surname || (showCode ? c.code : '');
  const title = c.name + (back ? ' back' : ' front');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={title}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <clipPath id={id}>
          <path d={body} />
        </clipPath>
        <linearGradient id={id + 'f'}>
          {[
            '#0006',
            '#fff2',
            '#0006',
            '#0001',
            '#fff3',
            '#fff0',
            '#0001',
            '#0004',
            '#fff2',
            '#0004',
          ].map((stop, i) => (
            <stop
              key={i}
              offset={[0, 0.12, 0.22, 0.32, 0.39, 0.55, 0.68, 0.78, 0.88, 1][i]}
              stopColor={stop}
            />
          ))}
        </linearGradient>
        <linearGradient id={id + 'g'} x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".24" />
          <stop offset=".32" stopOpacity="0" />
          <stop offset="1" stopOpacity=".14" />
        </linearGradient>
        <pattern
          id={id + 'p'}
          patternUnits="userSpaceOnUse"
          width="4"
          height="4"
        >
          <path stroke="#fff" opacity=".075" strokeWidth=".85" d="M0 4L4 0" />
        </pattern>
      </defs>
      <g clipPath={'url(#' + id + ')'}>
        <path d={body} fill={base} />
        {c.pattern === 'central' && <path fill={trim} d="M84 0h32v200H84z" />}
        <path
          d={motifs[c.pattern]}
          fill={stripe}
          opacity={c.pattern === 'pinstripes' ? 0.36 : 1}
        />
        {[0, 1].map((side) => (
          <g
            key={side}
            transform={side ? 'translate(200) scale(-1 1)' : undefined}
          >
            <path
              fill={side && c.pattern === 'halves' ? stripe : sleeve}
              d="M0 15L43 20Q37 44 46 76L37 95H0Z"
            />
            <path
              fill="#03091a"
              opacity=".17"
              d="M46 72L32 47L43 83L54 109L48 78L58 64Z M44 182L59 124L51 174L71 148L58 188Z"
            />
            <path
              stroke="#fff"
              opacity=".25"
              fill="none"
              d="M43 22Q39 49 46 71L50 80M52 139L55 100"
            />
            <path stroke={trim} strokeWidth="3" d="M40 27L76 15" />
            <path stroke={collar} strokeWidth="8" d="M3 64L41 86" />
            <path stroke={trim} strokeWidth="2" d="M4 59L42 81" />
            <path
              fill="#fff"
              opacity=".12"
              d="M5 69L26 48L40 25L29 51Z M48 23L74 19L44 37Z"
            />
          </g>
        ))}
        <path
          d="M43 177Q100 188 157 177"
          fill="none"
          stroke="#0004"
          strokeWidth="2"
        />
        {['f', 'g', 'p'].map((k) => (
          <path key={k} d={body} fill={'url(#' + id + k + ')'} />
        ))}
      </g>
      <path
        d={body}
        fill="none"
        stroke="#eff7ff"
        strokeOpacity=".42"
        strokeWidth="1.4"
      />
      <path
        d={
          back
            ? 'M75 11Q100 27 125 11Q100 13 75 11'
            : 'M75 11Q100 49 125 11Q100 16 75 11'
        }
        fill="#10192c"
        stroke={collar}
        strokeWidth="5"
      />
      <path
        d={back ? 'M77 13Q100 25 123 13' : 'M77 13Q100 45 123 13'}
        stroke={trim}
        strokeWidth="2"
        fill="none"
      />
      {!back && (
        <path
          d="M128 45l2 5 6 1-5 4 1 6-5-3-5 3 1-6-4-4 6-1z"
          fill={trim}
          stroke="#08122666"
        />
      )}
      <g
        fill="white"
        stroke="#0a1120"
        paintOrder="stroke"
        textAnchor="middle"
        fontFamily="var(--display, sans-serif)"
        fontWeight="700"
        strokeLinejoin="round"
      >
        <text
          x="100"
          y={number != null ? 69 : 105}
          strokeWidth="4.5"
          fontSize={surname ? 21 : 35}
          textLength={surname && surname.length > 7 ? 94 : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {label.toUpperCase()}
        </text>
        {number != null && (
          <text x="100" y="147" strokeWidth="5" fontSize="83">
            {number}
          </text>
        )}
      </g>
    </svg>
  );
}

export function ClubMonogram({ club: c, size = 48 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      role="img"
      aria-label={c.code}
    >
      <path
        fill={c.primary}
        stroke="#cbdfff99"
        strokeWidth="2"
        d="M7 15L39 5L73 15V52L40 76L7 52Z"
      />
      <path fill={c.secondary} d="M23 12L40 7L57 12V60L40 73L23 60Z" />
      <path fill="#091326" d="M3 27L77 21V51L3 57Z" />
      <path fill={c.accent} d="M3 24L77 18V22L3 28Z" />
      <text
        x="40"
        y="49"
        textAnchor="middle"
        fontFamily="var(--display, sans-serif)"
        fontWeight="800"
        fontStyle="italic"
        fontSize="31"
        fill="white"
        transform="rotate(-5 40 40)"
      >
        {c.code}
      </text>
    </svg>
  );
}
export function Identity({
  club,
  asset,
  usage,
  kind = 'crest',
  size = 48,
  abbreviation,
  children,
}: Partial<Props> & {
  asset?: Asset;
  usage?: Usage;
  kind?: Asset['type'];
  abbreviation: string;
  children?: ReactNode;
}) {
  const [failed, fail] = useState('');
  const art = resolveArt(kind, asset, club, usage);
  if (art.startsWith('/') && failed !== art)
    return (
      <Image
        unoptimized
        src={art}
        alt={abbreviation}
        width={size}
        height={size}
        onError={() => fail(art)}
      />
    );
  return (
    children ??
    (club ? (
      <ClubJersey club={club} size={size} />
    ) : kind === 'portrait' ? (
      <Silhouette size={size} />
    ) : (
      <span>{abbreviation}</span>
    ))
  );
}
