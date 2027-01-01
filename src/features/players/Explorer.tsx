'use client';
import { useState, useRef, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, X, CheckCircle2, Clock3 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ClubJersey, ClubMonogram } from '../clubs/Art';
import { findClub } from '@/data/clubs/catalogue';
import { competitions } from '@/data/clubs/leagues';
import { roles } from '@/engine/formations';
import {
  key,
  nation,
  matches,
  type PlayerRow,
  type SquadReport,
} from './model';
import { positions, previewRoles, supports } from './compatibility';
import './players.css';
import { Comparison } from './Comparison';
import type { Evidence } from './Analysis';
import { Profile } from './Profile';
import type { Game } from './performance';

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
function details(p: PlayerRow, report: SquadReport, compact = false) {
  return (
    <>
      {!compact && (
        <>
          <Shirt p={p} size={184} />
          <h2 id="person" className="display">
            {p.name}
          </h2>
        </>
      )}
      <p>{p.full && p.full !== p.name ? p.full : null}</p>
      <p>
        {findClub(p.clubId)?.name} · {p.season.replace('-', '/')} ·{' '}
        {p.nations.map(nation).join(', ') || 'Unknown'}
      </p>
      <dl>
        {[
          ['Primary', p.primary ?? 'Unresolved'],
          ['Secondary', p.secondary.join(' · ') || 'None supported'],
          ['Evidence', p.roleTier ?? p.confidence ?? 'Pilot review'],
          [
            'PitchAPI',
            p.providerLinked === undefined
              ? 'Unknown'
              : p.providerLinked
                ? 'Matched'
                : 'Not linked',
          ],
          ['Review', p.ready ? 'Local checks only' : 'Held for review'],
          ['Profile role', p.positionLabel || 'Unspecified'],
          ['Squad listing', p.member ? 'Matched' : 'Review'],

          ['Competitive appearance', p.senior ? 'Supported' : 'Unknown'],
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
      {p.ready && previewRoles(p).length > 0 && (
        <div className="labPreview">
          <b>Experimental fit · {previewRoles(p).join(' · ')}</b>
          <p>Preview only. These roles do not change the player record.</p>
        </div>
      )}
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
export default function Explorer({
  reports,
  profiles: initial = {},
  index = {},
  revision,
  previous,
  normalization,
}: {
  reports: SquadReport[];
  profiles?: Record<string, Game[]>;
  index?: Record<
    string,
    { apps: number; minutes: number | null; complete: boolean }
  >;
  revision?: string;
  normalization?: string;
  previous?: { key: string; ids: string[] };
}) {
  const [evidence, cache] = useState<Record<string, Evidence>>({});
  const historic = new Set(previous?.ids);
  const [profiles, setProfiles] = useState(initial);
  const [failure, fail] = useState('');
  const [pinned, pin] = useState<PlayerRow>();
  const [comparing, compare] = useState(false);
  const [volume, changeVolume] = useState('');
  async function open(p: PlayerRow) {
    inspect(p);
    compare(false);
    fail('');
    modal.current?.showModal();
    if ((!index[p.id] && !historic.has(p.id)) || profiles[p.id]) return;
    if (normalization)
      void fetch(
        '/dev/players/stats?' +
          new URLSearchParams({
            revision: normalization,
            season: 'normalized',
            player: p.id,
          }),
      )
        .then(async (res) => {
          if (res.ok) {
            const data: Evidence = await res.json();
            cache((old) => ({ ...old, [p.id]: data }));
          }
        })
        .catch(() => undefined);
    try {
      async function read(key: string, season: string): Promise<Game[]> {
        const res = await fetch(
          '/dev/players/stats?' +
            new URLSearchParams({ revision: key, player: p.id, season }),
        );
        if (!res.ok) throw Error();
        return res.json();
      }
      const [now, old] = await Promise.all([
        index[p.id] && revision ? read(revision, 'current') : [],
        previous && historic.has(p.id) ? read(previous.key, 'prior') : [],
      ]);
      const data = [...now, ...old];
      setProfiles((current) => ({ ...current, [p.id]: data }));
    } catch {
      fail(p.id);
    }
  }
  const [club, select] = useState(''),
    [league, filter] = useState(''),
    [query, search] = useState(''),
    [role, setRole] = useState(''),
    [country, setCountry] = useState(''),
    [quality, setQuality] = useState(''),
    [scope, setScope] = useState('any'),
    [limit, extend] = useState(36),
    [sort, order] = useState('shirt'),
    [player, inspect] = useState<PlayerRow>();
  const modal = useRef<HTMLDialogElement>(null);
  const pool = reports.filter(
    (r) => !league || findClub(r.code)?.leagueId === league,
  );
  const chosen = pool.filter((r) => !club || club === r.code);
  const players = chosen.flatMap((r) => r.players);
  const clubs = new Set(
    chosen
      .filter((r) => {
        const c = findClub(r.code)!;
        return [c.name, c.code, c.shortName, ...c.aliases].some((n) =>
          key(n).includes(key(query)),
        );
      })
      .map((r) => findClub(r.code)!.id),
  );
  const shown = players
    .filter((p) => {
      const x = index[p.id];
      if (!volume) return true;
      if (!x) return false;
      return volume === 'few'
        ? x.apps <= 5
        : volume === 'regular'
          ? x.apps >= 10
          : x.minutes != null &&
            (volume === 'short' ? x.minutes < 180 : x.minutes >= 900);
    })
    .filter((p) => {
      switch (quality) {
        case 'historical':
          return historic.has(p.id);
        case 'stats':
          return !!index[p.id] || !!initial[p.id];
        case 'complete':
          return index[p.id]?.complete;
        case 'partial':
          return index[p.id] && !index[p.id]?.complete;
        case 'absent':
          return !index[p.id] && !initial[p.id];
        case 'multi':
          return p.ready && p.secondary.length > 0;
        case 'pending':
          return !p.ready;
        case 'provider':
          return p.providerLinked === false;
        case 'role':
          return p.member && !p.primary;
        case 'membership':
          return !p.member;
        case 'provisional':
          return p.roleTier?.match(/Conflict|Provisional|Strong repeated/);
        default:
          return true;
      }
    })
    .filter((p) =>
      matches(p, clubs.has(p.clubId) ? '' : query, role, country, scope),
    )
    .sort(
      (a, b) =>
        (sort === 'shirt' ? (a.number ?? 1000) - (b.number ?? 1000) : 0) ||
        a.name.localeCompare(b.name, 'en'),
    );
  const ready = players.filter((p) => p.ready).length;
  function reset() {
    setQuality('');
    changeVolume('');
    setRole('');
    setScope('any');
    extend(36);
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
              2026/27 · Review · {reports.length} clubs ·{' '}
              {reports.reduce((sum, r) => sum + r.players.length, 0)} candidates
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
          <p>
            Run pnpm players --pilot or pnpm squads --all locally to load
            reviewed candidates.
          </p>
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
              <select
                aria-label="Club"
                value={club}
                onChange={(e) => {
                  select(e.target.value);
                  reset();
                }}
              >
                <option value="">All {pool.length} clubs in view</option>
                {pool.map((r) => (
                  <option key={r.code} value={r.code}>
                    {findClub(r.code)!.name} · {r.code}
                  </option>
                ))}
              </select>
              {current && (
                <ClubMonogram club={findClub(current.code)!} size={42} />
              )}
            </div>
            <section className="playerStatus">
              <div>
                <strong>{players.filter((p) => p.member).length}</strong>{' '}
                Matched
              </div>
              <div>
                <strong>{ready}</strong> Local fit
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
            <div className="playerTools" onChange={() => extend(36)}>
              <label>
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search players"
                  placeholder="Player or club"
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
                aria-label="Role scope"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
              >
                <option value="any">Either role</option>
                <option value="primary">Primary only</option>
                <option value="secondary">Secondary only</option>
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
            <div className="labControls">
              {pinned && (
                <button className="showStats" onClick={() => pin(undefined)}>
                  Comparing · {pinned.name} ×
                </button>
              )}
              {revision && (
                <select
                  aria-label="Playing time"
                  value={volume}
                  onChange={(e) => {
                    changeVolume(e.target.value);
                    extend(36);
                  }}
                >
                  <option value="">Any exposure</option>
                  <option value="few">1–5 appearances</option>
                  <option value="regular">10+ appearances</option>
                  <option value="short">Under 180 min</option>
                  <option value="long">900+ min</option>
                </select>
              )}
              {(revision || Object.keys(profiles).length > 0) && (
                <button
                  className="showStats"
                  aria-pressed={quality === 'stats'}
                  onClick={() => {
                    reset();
                    setQuality(quality === 'stats' ? '' : 'stats');
                  }}
                >
                  Season stats ·{' '}
                  {players.filter((p) => index[p.id] || initial[p.id]).length}
                </button>
              )}
              <select
                aria-label="Evidence filter"
                value={quality}
                onChange={(e) => {
                  setQuality(e.target.value);
                  extend(36);
                }}
              >
                <option value="">All records</option>
                {previous && (
                  <option value="historical">2025/26 evidence</option>
                )}
                <option value="stats">Season stats</option>
                <option value="complete">Core checks passed</option>
                <option value="partial">Partial or flagged</option>
                <option value="absent">No linked games</option>
                <option value="multi">Multi-position</option>
                <option value="pending">All holds</option>
                <option value="role">Role missing</option>
                <option value="membership">Membership pending</option>
                <option value="provider">PitchAPI unlinked</option>
                <option value="provisional">Inferred or disputed</option>
              </select>
              {current && (
                <details className="labCounts">
                  <summary>
                    Role coverage · {current.formations.length}/11 layouts
                  </summary>
                  <p>
                    Local role counts • Select a position to filter this squad.
                  </p>
                  <div>
                    {positions.map((r) => {
                      const count = players.filter(
                        (p) => p.ready && supports(p, r),
                      ).length;
                      return (
                        <button
                          key={r}
                          aria-pressed={role === r}
                          onClick={() => {
                            reset();
                            setRole(r);
                          }}
                        >
                          {r} <b>{count}</b>
                        </button>
                      );
                    })}
                  </div>
                </details>
              )}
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
                {shown.slice(0, limit).map((p) => {
                  const c = findClub(p.clubId)!;
                  return (
                    <button
                      key={c.code + p.id}
                      className="person"
                      aria-label={'Inspect ' + p.name}
                      style={{ '--kit': c.primary } as CSSProperties}
                      onClick={() => {
                        void open(p);
                      }}
                    >
                      <span className="roleTag">{info(p)}</span>
                      <span className="playerMark">
                        <ClubMonogram club={c} size={34} />
                      </span>
                      <Shirt p={p} size={138} />
                      <strong>{p.name}</strong>
                      <span>
                        {p.nations.map(nation).join(', ') || 'Unknown'} ·{' '}
                        {c.code}
                      </span>
                      {p.ready ? (
                        <small>
                          <CheckCircle2 size={13} />{' '}
                          {/Conflict|Provisional|Strong repeated/.test(
                            p.roleTier ?? '',
                          )
                            ? 'Provisional'
                            : 'Local fit'}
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
            {shown.length > limit && (
              <button className="moreSquads" onClick={() => extend(limit + 36)}>
                Show more · {limit} of {shown.length}
              </button>
            )}
            <aside>
              <h2>Source review</h2>
              <p>
                Squad listings are evidence of membership. Formal registration
                dates remain unverified. Flags show sporting nationality. No
                gameplay publication.
              </p>
              {current &&
                chosen.map((r) => (
                  <div key={r.code}>
                    <b>{r.code}</b> · {r.sourceCount} observations ·{' '}
                    {r.formations.length}/11 formations ·{' '}
                    <a href={r.source.url}>Squad revision</a>{' '}
                    {r.official && <a href={r.official}>Official check</a>}
                    {r.extra.length > 0 && (
                      <p>Unlinked team sheets — {r.extra.join(', ')}</p>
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
        <dialog
          className={player && profiles[player.id] ? 'hasStats' : ''}
          ref={modal}
          aria-labelledby="person"
        >
          <button
            className="dismiss"
            aria-label="Close"
            onClick={() => modal.current?.close()}
          >
            <X size={18} />
          </button>
          {player &&
            report &&
            (comparing &&
            pinned &&
            profiles[pinned.id] &&
            profiles[player.id] ? (
              <Comparison
                evidence={[evidence[pinned.id], evidence[player.id]]}
                a={pinned}
                b={player}
                first={profiles[pinned.id]!}
                second={profiles[player.id]!}
                back={() => compare(false)}
              />
            ) : profiles[player.id] ? (
              <>
                <div className="compareButtons">
                  {pinned && pinned.id !== player.id ? (
                    <button onClick={() => compare(true)}>
                      Compare with {pinned.name}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        pin(pinned ? undefined : player);
                        modal.current?.close();
                      }}
                    >
                      {pinned ? 'Clear comparison' : '＋ Pin for comparison'}
                    </button>
                  )}
                </div>
                <Profile
                  evidence={evidence[player.id]}
                  key={player.id}
                  games={profiles[player.id]!}
                  keeper={player.primary === 'GK'}
                  hero={
                    <>
                      <Shirt p={player} size={155} />
                      <div>
                        <b>
                          {
                            competitions.find(
                              (c) => c.id === findClub(player.clubId)?.leagueId,
                            )?.name
                          }{' '}
                          · Current club
                        </b>
                        <h2 id="person" className="display">
                          {player.name}
                        </h2>
                        <span>
                          {findClub(player.clubId)?.name} ·{' '}
                          {player.nations.map(nation).join(', ')}
                        </span>
                        <strong>
                          {info(player)}{' '}
                          {player.number != null ? ' · #' + player.number : ''}
                        </strong>
                      </div>
                    </>
                  }
                  details={details(player, report, true)}
                />
              </>
            ) : (
              <>
                {details(player, report)}
                <p>
                  {failure === player.id
                    ? 'Could not load this revision. Refresh and retry.'
                    : index[player.id] || historic.has(player.id)
                      ? 'Loading match history…'
                      : player.providerLinked
                        ? 'No confirmed appearance in this snapshot.'
                        : 'No linked match history. Identity review pending.'}
                </p>
              </>
            ))}
        </dialog>
      </div>
    </div>
  );
}
