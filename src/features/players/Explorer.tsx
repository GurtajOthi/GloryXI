'use client';
import { useState, useRef, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, X, CheckCircle2, Clock3 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ClubJersey, ClubMonogram } from '../clubs/Art';
import { findClub } from '@/data/clubs/catalogue';
import { competitions } from '@/data/clubs/leagues';
import { roles } from '@/engine/formations';
import { nation, matches, type PlayerRow, type SquadReport } from './model';
import './players.css';

function Shirt({ p, size }: { p: PlayerRow; size: number }) {
  const club = findClub(p.clubId)!;
  return (
    <ClubJersey
      club={club}
      back
      size={size}
      surname={p.short}
      number={p.number ?? undefined}
    />
  );
}
function info(p: PlayerRow) {
  return [p.primary || 'Role pending', ...p.secondary].join(' · ');
}
function details(p: PlayerRow, report: SquadReport) {
  return (
    <>
      <Shirt p={p} size={184} />
      <h2 id="person" className="display">
        {p.name}
      </h2>
      <p>{p.full && p.full !== p.name ? p.full : null}</p>
      <p>
        {findClub(p.clubId)?.name} · {p.season.replace('-', '/')} ·{' '}
        {p.nations.map(nation).join(', ')}
      </p>
      <dl>
        {[
          ['Position', info(p)],
          ['Profile role', p.positionLabel || 'Unspecified'],
          ['Squad listing', p.member ? 'Matched' : 'Review'],
          ['Shirt', p.number ?? 'Unconfirmed'],
          ['Born', p.born ?? 'Unconfirmed'],
          ['Loan', p.parent ? 'From ' + p.parent : 'Unconfirmed'],
          ['Checked', report.checked],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {[...p.review, ...p.notes].map((note) => (
        <p className="notice" key={note}>
          {note}
        </p>
      ))}
      <div className="playerLinks">
        {report.official && <a href={report.official}>Official list</a>}
        <a href={p.positionSource}>Role evidence</a>
        {p.profile && <a href={p.profile.url}>Biography</a>}
        {p.external && (
          <a href={'https://www.wikidata.org/wiki/' + p.external}>
            {p.external}
          </a>
        )}
      </div>
    </>
  );
}
export default function Explorer({ reports }: { reports: SquadReport[] }) {
  const [club, select] = useState(reports[0]?.code ?? ''),
    [league, filter] = useState(''),
    [query, search] = useState(''),
    [role, setRole] = useState(''),
    [country, setCountry] = useState(''),
    [sort, order] = useState('shirt'),
    [player, inspect] = useState<PlayerRow>();
  const modal = useRef<HTMLDialogElement>(null);
  const pool = reports.filter(
    (r) => !league || findClub(r.code)?.leagueId === league,
  );
  const chosen = pool.filter((r) => !club || club === r.code);
  const players = chosen.flatMap((r) => r.players);
  const shown = players
    .filter((p) => matches(p, query, role, country))
    .sort(
      (a, b) =>
        (sort === 'shirt' ? (a.number ?? 1000) - (b.number ?? 1000) : 0) ||
        a.name.localeCompare(b.name, 'en'),
    );
  const ready = players.filter((p) => p.ready).length;
  function reset() {
    setRole('');
    setCountry('');
    search('');
  }
  const current = chosen.length === 1 ? chosen[0] : undefined;
  const report = reports.find((r) => findClub(r.code)?.id === player?.clubId);
  return (
    <div className="squadroom">
      <header>
        <div>
          <BrandLogo />
          <Link href="/dev/clubs">
            <ArrowLeft size={16} /> Club collection
          </Link>
        </div>
      </header>
      <div className="roomInner">
        <div className="roomTitle">
          <div>
            <h1 className="display">
              Squad <em>room</em>
            </h1>
            <p>
              2026/27 · Local pilot ·{' '}
              {reports.reduce((sum, r) => sum + r.sourceCount, 0)} candidates
            </p>
          </div>
          <select
            aria-label="League"
            value={league}
            onChange={(e) => {
              filter(e.target.value);
              select('');
              reset();
            }}
          >
            <option value="">All five leagues</option>
            {competitions.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        {!reports.length ? (
          <p>Run pnpm players --pilot locally to load reviewed candidates.</p>
        ) : (
          <>
            <div className="teamTabs">
              <button
                aria-pressed={!club}
                onClick={() => {
                  select('');
                  filter('');
                  reset();
                }}
              >
                All clubs
              </button>
              {reports.map((r) => {
                const c = findClub(r.code)!;
                return (
                  <button
                    key={c.id}
                    aria-pressed={club === r.code || league === c.leagueId}
                    onClick={() => {
                      select(c.code);
                      filter('');
                      reset();
                    }}
                  >
                    <ClubMonogram club={c} size={32} />
                    {c.shortName}
                    <small>{r.sourceCount}</small>
                  </button>
                );
              })}
            </div>
            <section className="playerStatus">
              <div>
                <strong>{players.filter((p) => p.member).length}</strong>{' '}
                Matched
              </div>
              <div>
                <strong>{ready}</strong> Role checked
              </div>
              <div>
                <strong>{players.length - ready}</strong> In review
              </div>
              <div>
                <strong>
                  {players.filter((p) => p.primary).length}/{players.length}
                </strong>{' '}
                Primary roles
              </div>
            </section>
            <div className="playerTools">
              <label>
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search players"
                  placeholder="Search players"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <select
                aria-label="Position"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="">All positions</option>
                <option value="review">In review</option>
                {Object.entries(roles).map(([k, [name]]) => (
                  <option key={k} value={k}>
                    {k} · {name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Nationality"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                <option value="">All nations</option>
                {[...new Set(players.flatMap((p) => p.nations))]
                  .sort()
                  .map((c) => (
                    <option key={c} value={c}>
                      {nation(c)}
                    </option>
                  ))}
              </select>
              <select
                aria-label="Sort players"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="shirt">Shirt number</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>
            <div className="asOf">
              <span aria-live="polite">
                {shown.length} of {players.length} players
              </span>
              <span>
                Checked{' '}
                {current?.checked ??
                  [...new Set(chosen.map((r) => r.checked))].join(', ')}{' '}
                · Draft locked
              </span>
            </div>
            {shown.length === 0 ? (
              <button onClick={reset}>No matches · Clear filters</button>
            ) : (
              <div className="people">
                {shown.map((p) => {
                  const c = findClub(p.clubId)!;
                  return (
                    <button
                      key={c.code + p.id}
                      className="person"
                      aria-label={'Inspect ' + p.name}
                      style={{ '--kit': c.primary } as CSSProperties}
                      onClick={() => {
                        inspect(p);
                        modal.current?.showModal();
                      }}
                    >
                      <span className="roleTag">{info(p)}</span>
                      <span className="playerMark">
                        <ClubMonogram club={c} size={34} />
                      </span>
                      <Shirt p={p} size={138} />
                      <strong>{p.name}</strong>
                      <span>
                        {p.nations.map(nation).join(', ')} · {c.code}
                      </span>
                      {p.ready ? (
                        <small>
                          <CheckCircle2 size={13} /> Role checked
                        </small>
                      ) : (
                        <small className="notice">
                          <Clock3 size={13} /> Review
                        </small>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
            <aside>
              <h2>Source review</h2>
              <p>
                Squad listings are evidence of membership. Formal registration
                dates remain unverified. Flags show sporting nationality. No
                gameplay publication.
              </p>
              {chosen.map((r) => (
                <div key={r.code}>
                  <b>{r.code}</b> · {r.sourceCount} candidates / {r.listed}{' '}
                  listed · {r.formations.length}/11 formations ·{' '}
                  <a href={r.source.url}>Squad revision</a>{' '}
                  {r.official && <a href={r.official}>Official check</a>}
                  {r.extra.length > 0 && (
                    <p>Outside sample — {r.extra.join(', ')}</p>
                  )}
                </div>
              ))}
              <p>
                Adapted squad and biography facts from Wikipedia contributors,
                normalized and cross-checked under{' '}
                <a href="https://creativecommons.org/licenses/by-sa/4.0/">
                  CC BY-SA 4.0
                </a>
                . See linked revisions in each record. Wikidata identifiers and
                supplementary facts under CC0.
              </p>
            </aside>
          </>
        )}
        <dialog ref={modal} aria-labelledby="person">
          <button
            className="dismiss"
            aria-label="Close"
            onClick={() => modal.current?.close()}
          >
            <X size={18} />
          </button>
          {player && report && details(player, report)}
        </dialog>
      </div>
    </div>
  );
}
