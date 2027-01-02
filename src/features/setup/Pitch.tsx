import { useId } from 'react';
import { useState, useRef, useEffect } from 'react';
import { roles, layout } from '@/engine/formations';
import { empty, lineup, eligibility, type SquadSlot } from '@/engine/squad';
import type { Manager } from '../squad/useSquad';
import { Card } from '../squad/Card';
import { Plus } from 'lucide-react';
function Markings({ title }: { title: string }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 720 1090"
      role="img"
      aria-label={title}
      preserveAspectRatio="none"
      className="grass"
    >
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
export function Pitch({
  formation,
  manager,
  ratings = true,
  renderPlayer,
  onSlot,
}: {
  formation: string;
  manager?: Manager;
  renderPlayer?: (
    player: NonNullable<SquadSlot['player']>,
    slot: SquadSlot,
  ) => React.ReactNode;
  onSlot?: (slot: SquadSlot) => void;
  ratings?: boolean;
}) {
  const squad = manager?.squad ?? empty(formation);
  const slots = lineup(squad);
  const active = slots.find((x) => x.id === squad.selected);
  const box = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<'pick' | 'details' | null>(null);
  const start = useRef<{ x: number; y: number; id: string } | null>(null);
  const [drag, setDrag] = useState<{
    x: number;
    y: number;
    slot: SquadSlot;
  } | null>(null);
  const suppress = useRef(false);
  const origin = drag?.slot ?? (squad.moving ? active : undefined);
  const send = manager?.dispatch;
  const lab = process.env.NODE_ENV === 'development' ? manager?.lab : undefined;
  const cancel = () => {
    setPanel(null);
    box.current?.close();
    send?.({ type: 'CANCEL_SELECTION' });
  };
  useEffect(() => {
    if (panel) box.current?.showModal();
  }, [panel]);
  useEffect(() => {
    if (!active && !drag) return;
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        start.current = null;
        setDrag(null);
        send?.({ type: 'CANCEL_SELECTION' });
      }
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [active, drag, send]);
  function destination(to: SquadSlot) {
    if (!origin?.player || origin.id === to.id) return;
    if (to.player && eligibility(to.player, origin) === 'incompatible')
      return 'incompatible';
    return eligibility(origin.player, to);
  }
  function move(from: string, to: SquadSlot) {
    if (from === to.id) return cancel();
    send?.({
      type: to.player ? 'SWAP_PLAYERS' : 'MOVE_PLAYER',
      from,
      to: to.id,
    });
  }
  function select(slot: SquadSlot) {
    if (origin) return move(origin.id, slot);
    if (onSlot) return onSlot(slot);
    if (active === slot) return cancel();
    send?.({ type: 'SELECT_POSITION', slot: slot.id });
    if (slot.player) setPanel('details');
  }
  return (
    <>
      <div
        className="pitch"
        data-rows={layout(formation).rowCount}
        data-filled={!!squad.assignments.length}
      >
        <Markings
          title={
            formation +
            ' formation preview, ' +
            (11 - squad.assignments.length) +
            ' empty positions'
          }
        />
        {slots.map((slot) => {
          const { player, id, label, x, y } = slot;
          const style = { left: x * 100 + '%', top: y * 100 + '%' };
          const content = player ? (
            (renderPlayer?.(player, slot) ?? (
              <Card player={player} ratings={ratings} role={label} />
            ))
          ) : (
            <>
              <i>
                <Plus strokeWidth={2.4} />
              </i>
              <b>{label}</b>
            </>
          );
          if (!manager)
            return (
              <span key={id} className="position" style={style}>
                {content}
              </span>
            );
          const fit = destination(slot);
          return (
            <button
              className="position"
              key={player?.versionId ?? id}
              data-slot={id}
              data-card={!!player}
              data-fit={fit}
              aria-label={[
                id,
                slot.role,
                player?.fullName ?? 'empty',
                ratings ? player?.rating : undefined,
                fit,
              ]
                .filter(Boolean)
                .join(', ')}
              title={player?.fullName ?? slot.role}
              aria-pressed={slot === active || origin?.id === id}
              style={style}
              onClick={(e) => {
                if (!suppress.current || e.detail === 0) select(slot);
                suppress.current = false;
              }}
              onPointerDown={(e) => {
                suppress.current = false;
                if (!player || !e.isPrimary || e.button !== 0) return;
                start.current = { id, x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const p = start.current;
                if (
                  !p ||
                  p.id !== id ||
                  !e.isPrimary ||
                  !e.currentTarget.hasPointerCapture(e.pointerId)
                )
                  return;
                if (
                  Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7 ||
                  suppress.current
                ) {
                  suppress.current = true;
                  setDrag({ slot, x: e.clientX, y: e.clientY });
                }
              }}
              onPointerCancel={() => {
                start.current = null;
                setDrag(null);
              }}
              onPointerUp={(e) => {
                if (!start.current || !e.isPrimary) return;
                start.current = null;
                setDrag(null);
                if (!suppress.current) return;
                const target = document
                  .elementFromPoint(e.clientX, e.clientY)
                  ?.closest<HTMLElement>('[data-slot]');
                const to = slots.find((t) => t.id === target?.dataset.slot);
                if (to) move(id, to);
                else cancel();
              }}
            >
              {content}
            </button>
          );
        })}
      </div>
      {manager && (
        <>
          {drag?.slot.player && (
            <span className="ghost" style={{ left: drag.x, top: drag.y }}>
              {renderPlayer?.(drag.slot.player, drag.slot) ?? (
                <Card player={drag.slot.player} ratings={ratings} />
              )}
            </span>
          )}
          {active && !onSlot && !panel && (
            <div className="context">
              <div>
                <strong>
                  {active.label} · {active.role}
                </strong>
                <p>
                  {squad.moving
                    ? 'Choose a destination. Solid for natural, dashed for secondary.'
                    : roles[active.label][1]}
                </p>
              </div>
              {process.env.NODE_ENV === 'development' &&
                lab &&
                !active.player && (
                  <button onClick={() => setPanel('pick')}>Add player</button>
                )}
              <button onClick={cancel}>Cancel</button>
            </div>
          )}
          <div className="feedback" role="status">
            {squad.message || manager.warning}
          </div>
          {lab && (
            <lab.Tools
              squad={squad}
              load={(next) =>
                send?.(
                  next.assignments.length
                    ? { type: 'RESTORE_SQUAD', squad: next }
                    : { type: 'RESET_SQUAD' },
                )
              }
            />
          )}
          <dialog
            className="inspection"
            ref={box}
            aria-label={panel === 'pick' ? 'Choose a player' : 'Player details'}
            onCancel={cancel}
            onClick={(e) => {
              if (e.target === e.currentTarget) cancel();
            }}
          >
            {panel && active && (
              <div className="sheet">
                <div className="top">
                  <h2 className="display">
                    {active.label} · {active.role}
                  </h2>
                  <button onClick={cancel}>Close</button>
                </div>
                <div className="body">
                  {process.env.NODE_ENV === 'development' &&
                    panel === 'pick' &&
                    lab?.players
                      .filter((p) => eligibility(p, active) !== 'incompatible')
                      .map((p) => {
                        const used = squad.assignments.some(
                          (a) => a.player.id === p.id,
                        );
                        return (
                          <button
                            className="candidate"
                            key={p.versionId}
                            disabled={used}
                            onClick={() => {
                              send?.({
                                type: 'ASSIGN_PLAYER',
                                player: p,
                                slot: active.id,
                              });
                              box.current?.close();
                              setPanel(null);
                            }}
                          >
                            <Card
                              player={p}
                              ratings={ratings}
                              variant="selection"
                              fit={eligibility(p, active)}
                            />
                            {used ? 'In XI' : 'Add'}
                          </button>
                        );
                      })}
                  {panel === 'details' && active.player && (
                    <Card
                      player={active.player}
                      ratings={ratings}
                      variant="expanded"
                      fit={eligibility(active.player, active)}
                    />
                  )}
                </div>
                {panel === 'details' && (
                  <button
                    className="primary done"
                    onClick={() => {
                      send?.({
                        type: 'SELECT_POSITION',
                        slot: active.id,
                        moving: true,
                      });
                      box.current?.close();
                      setPanel(null);
                      document
                        .querySelector<HTMLButtonElement>(
                          '[data-slot="' + active.id + '"]',
                        )
                        ?.focus();
                    }}
                  >
                    Move or swap
                  </button>
                )}
              </div>
            )}
          </dialog>
        </>
      )}
    </>
  );
}
