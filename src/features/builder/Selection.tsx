import { useEffect, useState, useRef } from 'react';
import { X, Plus, Search, SlidersHorizontal, ArrowLeft } from 'lucide-react';
import { competitions } from '@/data/clubs/leagues';
import { roles } from '@/engine/formations';
import { eligibility, type Squad, type SquadSlot } from '@/engine/squad';
import { nation } from '../players/model';
import { classify, previewRoles } from '../players/compatibility';
import { Profile } from '../players/Profile';
import { type Evidence } from '../players/Analysis';
import type { Game } from '../players/performance';
import { ClubJersey, ClubMonogram } from '../clubs/Art';
import {
  measure,
  sortKeys,
  candidates,
  clubs,
  defaults,
  type Entry,
  type Pool,
} from './roster';

export function Kit({ p, size }: { p: Entry; size: number }) {
  return (
    <ClubJersey
      club={clubs.get(p.clubId)!}
      size={size}
      surname={p.shirt}
      number={p.number ?? undefined}
      back
    />
  );
}
function Bio({ p, pool, slot }: { p: Entry; pool: Pool; slot: SquadSlot }) {
  const [data, set] = useState<{ games: Game[]; evidence?: Evidence }>();
  const [error, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function read(revision: string, season: string) {
      const res = await fetch(
        '/dev/players/stats?' +
          new URLSearchParams({ player: p.id, revision, season }),
        { signal: controller.signal },
      );
      if (res.status === 404 && season !== 'normalized') return [];
      if (!res.ok) throw Error();
      return res.json();
    }
    Promise.all([
      read(pool.current, 'current'),
      read(pool.prior, 'prior'),
      read(pool.normalized, 'normalized').catch(() => undefined),
    ])
      .then(([a, b, evidence]) => set({ games: [...a, ...b], evidence }))
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [pool, p]);
  const club = clubs.get(p.clubId)!;
  const exp = previewRoles(p);
  const age =
    p.born && /^\d{4}-\d{2}-\d{2}$/.test(p.born)
      ? 2027 - Number(p.born.slice(0, 4)) - Number(p.born.slice(5) > '01-01')
      : null;
  const hero = (
    <>
      <Kit p={p} size={142} />
      <div>
        <b className="bClub">
          <ClubMonogram club={club} size={30} />
          {club.name} · {competitions.find((l) => l.id === p.league)?.name}
        </b>
        <h2 className="display">{p.displayName}</h2>
        <span>
          {p.nations.map(nation).join(' / ') || 'Nationality unavailable'}{' '}
          {age !== null && ' · ' + age + ' yrs'} ·{' '}
          {p.number == null ? 'No number' : '#' + p.number}
        </span>
        <strong>
          {p.primary}
          {p.secondary.length ? ' · ' + p.secondary.join(' / ') : ''} ·{' '}
          {classify(p, slot.label)} at {slot.label}
        </strong>
      </div>
    </>
  );
  const details = (
    <p className="periodNote">
      Natural {p.primary} · Verified secondary{' '}
      {p.secondary.join(', ') || 'none'} · Experimental only{' '}
      {exp.join(', ') || 'none'}. Other roles unavailable. Age at 1 Jan 2027.
    </p>
  );
  if (!data)
    return (
      <>
        <div className="statHero">{hero}</div>
        <p className="periodNote" role="status">
          {error
            ? 'Performance unavailable. You can still select this player.'
            : 'Loading performance…'}
        </p>
      </>
    );
  return (
    <Profile
      hero={hero}
      games={data.games}
      keeper={p.primary === 'GK'}
      details={details}
      evidence={data.evidence}
    />
  );
}
export function Selection({
  slot,
  pool,
  squad,
  move,
  close,
  change,
}: {
  slot: SquadSlot;
  pool: Pool;
  squad: Squad;
  move: () => void;
  close: () => void;
  change: (p?: Entry) => void;
}) {
  const [player, inspect] = useState(slot.player as Entry | undefined);
  const modal = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [f, set] = useState(defaults);
  const [limit, more] = useState(24);
  const [extra, expand] = useState(false);
  const [countries] = useState(() =>
    [...new Set(pool.players.flatMap((p) => p.nations))].sort((a, b) =>
      nation(a).slice(4).localeCompare(nation(b).slice(4)),
    ),
  );
  const selected = new Set(squad.assignments.map((a) => a.player.id));
  const rows = candidates(pool.players, slot, f);
  const count = rows.filter((p) => !selected.has(p.id)).length;
  const assigned = player?.id === slot.player?.id;
  useEffect(() => {
    modal.current?.showModal();
  }, []);
  function patch(next: Partial<typeof f>) {
    set({ ...f, ...next });
    more(24);
    scroll.current?.scrollTo(0, 0);
  }
  function field(k: keyof typeof f, title: string, items: string[][]) {
    return (
      <select
        aria-label={title}
        value={f[k]}
        onChange={(e) =>
          patch({
            [k]: e.target.value,
            ...(k === 'league' ? { club: '' } : {}),
          })
        }
      >
        {k !== 'sort' && <option value="">{title}</option>}
        {items.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    );
  }
  const positions = Object.keys(roles).map((r) => [r, r]);
  const goBack = () => (player && !assigned ? inspect(undefined) : close());
  return (
    <dialog
      className="bSelect"
      ref={modal}
      aria-label={'Choose ' + slot.id}
      onCancel={(e) => {
        e.preventDefault();
        goBack();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="bWindow">
        <div className="bTitle">
          <span>{slot.label}</span>
          <div>
            <h2 className="display">{player ? 'Player profile' : slot.role}</h2>
            <small>
              {player
                ? 'Modern · 2026/27'
                : count + ' available · Strict positions'}
            </small>
          </div>
          {player && !assigned && (
            <button onClick={goBack}>
              <ArrowLeft size={17} />
              Back
            </button>
          )}
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {player && (
          <>
            <div className="bBio">
              <Bio p={player} pool={pool} slot={slot} />
            </div>
            <div className="bFooter">
              {assigned ? (
                <>
                  <button onClick={move}>Move</button>
                  <button onClick={() => change()}>Remove</button>
                  <button
                    className="bAction"
                    onClick={() => inspect(undefined)}
                  >
                    Replace
                  </button>
                </>
              ) : (
                <button
                  className="bAction"
                  disabled={selected.has(player.id)}
                  onClick={() => change(player)}
                >
                  {selected.has(player.id)
                    ? 'Already in XI'
                    : 'Select ' + player.displayName}
                </button>
              )}
            </div>
          </>
        )}
        <div className="bBrowse" hidden={!!player}>
          <div className="bFilters">
            <label>
              <Search size={18} />
              <input
                type="search"
                placeholder="Search players or clubs"
                aria-label="Search players or clubs"
                value={f.query}
                onChange={(e) => patch({ query: e.target.value })}
              />
            </label>
            <button aria-expanded={extra} onClick={() => expand(!extra)}>
              <SlidersHorizontal size={17} />
              Filters
            </button>
            {field(
              'league',
              'All leagues',
              competitions.map((l) => [l.id, l.name]),
            )}
            {field(
              'club',
              'All clubs',
              [...clubs.values()]
                .filter((c) => !f.league || f.league === c.leagueId)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((c) => [c.id, c.name]),
            )}
            {extra && (
              <>
                {field(
                  'nation',
                  'Nationality',
                  countries.map((c) => [c, nation(c)]),
                )}
                {field('fit', 'Position fit', [
                  ['natural', 'Natural'],
                  ['secondary', 'Secondary'],
                ])}
                {field('primary', 'Primary role', positions)}
                {field('secondary', 'Secondary role', positions)}
              </>
            )}
          </div>
          <div className="bSort">
            <button onClick={() => patch(defaults)}>
              Reset
              {!extra && [f.nation, f.fit, f.primary, f.secondary].some(Boolean)
                ? ' · Filters active'
                : ''}
            </button>
            {field(
              'sort',
              'Sort by',
              ['Name', 'Club', ...Object.keys(sortKeys)].map((v) => [
                v,
                'Sort · ' + v,
              ]),
            )}
          </div>
          <div className="bRows" ref={scroll}>
            {!rows.length && (
              <p className="periodNote">
                No eligible matches. Try another name or reset your filters.
              </p>
            )}
            {rows.slice(0, limit).map((p) => (
              <div className="bRow" key={p.id}>
                <button className="bInspect" onClick={() => inspect(p)}>
                  <Kit p={p} size={58} />
                  <span>
                    <strong>{p.displayName}</strong>
                    <small>
                      {p.club} · {p.primary} ·{' '}
                      {eligibility(p, slot) === 'natural'
                        ? 'Natural'
                        : 'Secondary'}
                    </small>
                    {Object.hasOwn(sortKeys, f.sort) && (
                      <small>
                        {measure(p, f.sort) ?? '—'} {f.sort.toLowerCase()} ·
                        26/27
                      </small>
                    )}
                  </span>
                </button>
                <button
                  disabled={selected.has(p.id)}
                  aria-label={'Add ' + p.displayName}
                  className="bAdd"
                  onClick={() => change(p)}
                >
                  {selected.has(p.id) ? 'In XI' : <Plus size={20} />}
                </button>
              </div>
            ))}
            {rows.length > limit && (
              <button className="bMore" onClick={() => more(limit + 24)}>
                More players
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
