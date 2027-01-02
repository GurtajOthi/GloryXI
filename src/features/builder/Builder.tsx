'use client';
import { useEffect, useState, useRef } from 'react';
import {
  ChevronRight,
  Trash2,
  Undo2,
  Check,
  Plus,
  ArrowLeft,
  Shirt,
} from 'lucide-react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { Pitch } from '../setup/Pitch';
import { restore } from '../setup/options';
import { formations } from '@/engine/formations';
import {
  empty,
  apply,
  lineup,
  validate,
  type Squad,
  type SquadAction,
  type SquadSlot,
} from '@/engine/squad';
import {
  clubs,
  pack,
  restoreXI,
  storage,
  type Entry,
  type Pool,
} from './roster';
import { ClubMonogram } from '../clubs/Art';
import { Kit, Selection } from './Selection';
import './builder.css';

export default function Builder() {
  const [pool, load] = useState<Pool>();
  const [error, fail] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    fetch('/dev/squad/pool', { signal: c.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        load(await r.json());
      })
      .catch(() => {
        if (!c.signal.aborted) fail(true);
      });
    return () => c.abort();
  }, []);
  if (!pool)
    return (
      <div className="builder boot" role="status">
        <BrandLogo />
        {error ? (
          <>
            <p>Private roster unavailable. Check the local snapshot.</p>
            <button onClick={() => location.reload()}>Retry</button>
          </>
        ) : (
          'Preparing your team sheet…'
        )}
      </div>
    );
  return <Session pool={pool} />;
}
function Session({ pool }: { pool: Pool }) {
  const [past, history] = useState<Squad[]>([]);
  const [slot, choose] = useState<SquadSlot>();
  const clear = useRef<HTMLDialogElement>(null);
  const [initial] = useState(restore);
  const [recovery] = useState(() => {
    const fresh = empty(initial.formation);
    try {
      const raw = localStorage.getItem(storage);
      if (raw !== null) {
        const saved = restoreXI(raw, pool);
        if (saved) return { squad: saved };
        return { squad: fresh, blocked: true };
      }
    } catch {
      return {
        squad: fresh,
        notice: 'Storage unavailable. Changes last until refresh.',
      };
    }
    return { squad: fresh };
  });
  const [notice, warn] = useState(recovery.notice ?? '');
  const [blocked, block] = useState(recovery.blocked ?? false);
  const [squad, update] = useState(recovery.squad);

  const state = validate(squad);
  function commit(next: Squad, undo = false) {
    update(next);
    if (
      next.formation === squad.formation &&
      next.assignments === squad.assignments
    )
      return;
    history(
      undo
        ? past.slice(0, -1)
        : [
            ...past.slice(-19),
            { ...squad, selected: null, moving: false, message: '' },
          ],
    );
    if (blocked) return;
    try {
      localStorage.setItem(storage, pack(next, pool.revision));
      warn('');
    } catch {
      warn('Storage unavailable. Changes last until refresh.');
    }
  }
  function dispatch(action: SquadAction) {
    const next = apply(squad, action);
    commit(next);
    return next;
  }
  function open(s: SquadSlot) {
    if (squad.moving) {
      dispatch({
        type: s.player ? 'SWAP_PLAYERS' : 'MOVE_PLAYER',
        from: squad.selected!,
        to: s.id,
      });
      return;
    }
    choose(s);
  }
  function close() {
    choose(undefined);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>('[data-slot="' + slot?.id + '"]')
        ?.focus({ preventScroll: true }),
    );
  }
  function change(p?: Entry) {
    if (!slot) return;
    const base = {
      ...empty(squad.formation),
      assignments: squad.assignments.filter((a) => a.slot !== slot.id),
    };
    const next = p
      ? apply(base, { type: 'ASSIGN_PLAYER', slot: slot.id, player: p })
      : { ...base, message: 'Player removed.' };
    if (p && next.assignments.length === base.assignments.length) return;
    commit(next);
    close();
  }
  const slots = lineup(squad);
  function label(p: Entry) {
    const same = squad.assignments.some(
      (a) => a.player.id !== p.id && (a.player as Entry).shirt === p.shirt,
    );
    return same ? p.displayName.slice(0, 1) + '. ' + p.shirt : p.shirt;
  }
  return (
    <div className="builder" data-reduced={initial.reduced}>
      <header>
        <div className="bWrap">
          <Link href="/">
            <BrandLogo />
          </Link>
          <Link href="/dev/players">
            <ArrowLeft size={16} />
            Squad Room
          </Link>
        </div>
      </header>
      <div className="bWrap">
        <div className="bLead">
          <div>
            <small>Modern · 2026/27 · Private</small>
            <h1 className="display">
              Squad <em>Builder</em>
            </h1>
          </div>
          <div className="bTools">
            <select
              aria-label="Formation"
              value={squad.formation}
              onChange={(e) =>
                dispatch({
                  type: 'CHANGE_FORMATION',
                  formation: e.target.value,
                })
              }
            >
              {formations.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <button
              disabled={!past.length}
              onClick={() => commit(past.at(-1)!, true)}
              aria-label="Undo"
            >
              <Undo2 size={18} />
              Undo
            </button>
            <button
              disabled={!state.count}
              onClick={() => clear.current?.showModal()}
              aria-label="Clear XI"
            >
              <Trash2 size={17} />
              Clear
            </button>
          </div>
        </div>
        {blocked && (
          <div className="bWarning" role="alert">
            Save incompatible or from another snapshot. Autosave paused.{' '}
            <button
              onClick={() => {
                try {
                  localStorage.setItem(
                    storage + '.backup.' + Date.now(),
                    localStorage.getItem(storage) ?? '',
                  );
                  localStorage.setItem(storage, pack(squad, pool.revision));
                  block(false);
                } catch {
                  warn('Backup failed. Original save retained.');
                }
              }}
            >
              Back up old save and use this XI
            </button>
          </div>
        )}
        {notice && <p role="alert">{notice}</p>}
        <div className="bGrid">
          <div className="bField squad">
            <div className="bProgress">
              <strong>
                {state.complete ? (
                  <>
                    <Check size={18} /> XI complete
                  </>
                ) : squad.moving ? (
                  'Select a highlighted position'
                ) : (
                  'Starting XI'
                )}
              </strong>
              <div className="ticks">
                {slots.map((s, i) => (
                  <i key={s.id} data-active={i < state.count} />
                ))}
              </div>
              <b>{state.count} / 11</b>
            </div>
            {squad.moving && (
              <button
                className="bCancel"
                onClick={() => dispatch({ type: 'CANCEL_SELECTION' })}
              >
                Cancel move
              </button>
            )}
            <Pitch
              formation={squad.formation}
              ratings={false}
              manager={{
                ...state,
                lab: undefined,
                warning: '',
                squad,
                dispatch,
              }}
              onSlot={open}
              renderPlayer={(p, s) => (
                <span className="bKit">
                  <Kit p={p as Entry} size={92} />
                  <span>
                    <b>{s.label}</b> {label(p as Entry)}
                  </span>
                </span>
              )}
            />
          </div>
          <aside className="bBench">
            <div>
              <Shirt size={21} />
              <h2 className="display">Team sheet</h2>
              <span>{squad.formation}</span>
            </div>
            {slots.map((s) => (
              <button key={s.id} onClick={() => open(s)}>
                <b>{s.label}</b>
                {s.player ? (
                  <>
                    <ClubMonogram
                      club={clubs.get(s.player.clubId)!}
                      size={30}
                    />
                    <strong>{s.player.displayName}</strong>
                    <ChevronRight size={17} />
                  </>
                ) : (
                  <>
                    <span>{s.role}</span>
                    <Plus size={17} />
                  </>
                )}
              </button>
            ))}
            <p>
              {state.complete
                ? 'All eleven positions filled. Select a player to make changes.'
                : 'Choose a position to add a player. Drag shirts or select Move to rearrange.'}
            </p>
          </aside>
        </div>
      </div>
      <dialog ref={clear} aria-label="Clear starting XI" className="bConfirm">
        <h2 className="display">Clear starting XI?</h2>
        <p>You can undo this during the current session.</p>
        <button onClick={() => clear.current?.close()}>Cancel</button>
        <button
          className="bAction"
          onClick={() => {
            dispatch({ type: 'RESET_SQUAD' });
            clear.current?.close();
          }}
        >
          Clear all
        </button>
      </dialog>
      {slot && (
        <Selection
          pool={pool}
          slot={slot}
          squad={squad}
          close={close}
          change={change}
          move={() => {
            dispatch({ type: 'SELECT_POSITION', slot: slot.id, moving: true });
            close();
          }}
        />
      )}
    </div>
  );
}
