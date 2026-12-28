'use client';
import { useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Search,
  Shirt,
  Shield,
  Rows3,
  Maximize2,
  ArrowUpCircle,
} from 'lucide-react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { Flag } from '@/features/setup/Controls';
import { competitions } from '@/data/clubs/leagues';
import { catalogue, eligible, type Club } from '@/data/clubs/catalogue';
import { ClubJersey, ClubMonogram, Identity } from './Art';
import './explorer.css';

const modes = ['Jerseys', 'Monograms', 'Compact', 'Reveal'] as const;
const icons = [Shirt, Shield, Rows3, Maximize2];
function theme(c: Club) {
  return {
    '--home': c.primary,
    '--away': c.secondary,
    '--detail': c.accent,
  } as CSSProperties;
}
function Details({ club: c }: { club: Club }) {
  const league = competitions.find((l) => l.id === c.leagueId)!;
  return (
    <>
      <strong>{c.name}</strong>
      <span className="division">
        {league.name} · {c.country}
      </span>
      <span className="swatches">
        <i />
        {c.primary.toUpperCase()}
        <i />
        {c.secondary.toUpperCase()}
      </span>
    </>
  );
}
export default function Explorer() {
  const preview = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState(''),
    [query, setQuery] = useState(''),
    [reverse, sort] = useState(false);
  const [mode, view] = useState<(typeof modes)[number]>('Jerseys'),
    [chosen, choose] = useState(''),
    [back, flip] = useState(false);
  const clubs = eligible(filter ? [filter] : undefined, query).sort(
    (a, b) => a.name.localeCompare(b.name, 'en') * (reverse ? -1 : 1),
  );
  const index = Math.max(
    0,
    clubs.findIndex((c) => c.id === chosen),
  );
  const focus = clubs[index];
  function step(n: number) {
    choose(clubs[(index + n + clubs.length) % clubs.length]!.id);
  }
  return (
    <div className="museum">
      <header>
        <div className="shell">
          <BrandLogo />
          <Link href="/dev/players">
            Player squads <ArrowRight size={16} />
          </Link>
        </div>
      </header>
      <div className="shell">
        <div className="catalogueTitle">
          <div>
            <h1 className="display">
              Club <em>collection</em>
            </h1>
            <p aria-live="polite">
              {clubs.length} of {catalogue.length} clubs ·{' '}
              {filter
                ? competitions.find((l) => l.id === filter)?.name
                : 'All five leagues'}
            </p>
          </div>
          <label>
            <Search size={18} />
            <input
              type="search"
              placeholder="Find a club or code"
              aria-label="Search clubs"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="filters">
          <button aria-pressed={!filter} onClick={() => setFilter('')}>
            All clubs <span>{catalogue.length}</span>
          </button>
          {competitions.map((l, i) => (
            <button
              key={l.id}
              aria-pressed={filter === l.id}
              onClick={() => setFilter(l.id)}
              style={{ '--league': l.accent } as CSSProperties}
            >
              <Flag index={i} />
              {l.name}
              <span>{l.count}</span>
            </button>
          ))}
        </div>
        <div className="views">
          {modes.map((m, i) => {
            const Icon = icons[i]!;
            return (
              <button
                ref={m === 'Reveal' ? preview : undefined}
                key={m}
                aria-pressed={mode === m}
                onClick={() => view(m)}
              >
                <Icon size={17} />
                {m}
              </button>
            );
          })}
          <button
            onClick={() => sort(!reverse)}
            aria-label="Reverse alphabetical order"
          >
            <ArrowUpDown size={15} />
            {reverse ? 'Z–A' : 'A–Z'}
          </button>
        </div>
        {!focus ? (
          <p className="emptyList">
            No clubs found.{' '}
            <button
              onClick={() => {
                setFilter('');
                setQuery('');
              }}
            >
              Clear filters
            </button>
          </p>
        ) : mode === 'Reveal' ? (
          <section className="showcase" style={theme(focus)}>
            <div className="showArt">
              <ClubJersey
                club={focus}
                size={335}
                back={back}
                number={back ? 11 : undefined}
              />
            </div>
            <div className="revealInfo" aria-live="polite">
              <ClubMonogram club={focus} size={68} />
              <Details club={focus} />
              <p>
                {focus.promoted ? 'Newly promoted' : 'Continuing club'} ·
                2026/27
              </p>
              <div className="stepper">
                <button
                  aria-label="Previous club"
                  disabled={clubs.length < 2}
                  onClick={() => step(-1)}
                >
                  <ArrowLeft size={19} />
                </button>
                {index + 1} / {clubs.length}
                <button
                  aria-label="Next club"
                  disabled={clubs.length < 2}
                  onClick={() => step(1)}
                >
                  <ArrowRight size={19} />
                </button>
                <button onClick={() => flip(!back)}>
                  {back ? 'Show front' : 'Show back'}
                </button>
              </div>
            </div>
          </section>
        ) : (
          <div className="collection" data-mode={mode}>
            {clubs.map((c) => (
              <button
                className="clubTile"
                key={c.id}
                style={theme(c)}
                onClick={() => {
                  choose(c.id);
                  view('Reveal');
                  flip(false);
                  window.scrollTo(0, 0);
                  preview.current?.focus();
                }}
              >
                <span className="tileHead">
                  {mode === 'Jerseys' ? (
                    <Identity club={c} abbreviation={c.code}>
                      <ClubMonogram club={c} size={41} />
                    </Identity>
                  ) : (
                    c.code
                  )}
                  {c.promoted && (
                    <span title="Newly promoted" aria-label="Newly promoted">
                      <ArrowUpCircle size={13} /> Up
                    </span>
                  )}
                </span>
                <span className="tileArt">
                  {mode === 'Jerseys' ? (
                    <ClubJersey club={c} />
                  ) : (
                    <ClubMonogram
                      club={c}
                      size={mode === 'Compact' ? 50 : 114}
                    />
                  )}
                </span>
                <Details club={c} />
              </button>
            ))}
          </div>
        )}
        <footer>
          Original GloryXI artwork · Development preview · Up = newly promoted
        </footer>
      </div>
    </div>
  );
}
