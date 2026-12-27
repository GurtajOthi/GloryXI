import { useEffect, useState } from 'react';
import { apply, empty, validate, type SquadAction } from '@/engine/squad';
import { recover, serialize } from '@/engine/recovery';
import { restore } from '../setup/options';
import { clickSound } from '../setup/audio';
type Lab = typeof import('./lab');
export function useSquad(sound: boolean) {
  const [squad, setSquad] = useState(empty());
  const [lab, setLab] = useState<Lab>();
  const [warning, warn] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    async function init() {
      const preview =
        process.env.NODE_ENV === 'development' &&
        new URLSearchParams(location.search).get('squad') === 'lab'
          ? await import('./lab')
          : undefined;
      if (!active) return;
      setLab(preview);
      setSquad(empty(restore().formation));
      try {
        const raw = localStorage.getItem(
          preview ? 'glory.lab.v1' : 'glory.xi.v1',
        );
        if (raw !== null) {
          const saved = recover(raw, preview?.players ?? []);
          if (saved)
            setSquad(apply(empty(), { type: 'RESTORE_SQUAD', squad: saved }));
          else warn('Saved squad incompatible. Starting with an empty pitch.');
        }
      } catch {
        warn('Squad storage unavailable. Changes last until refresh.');
      }
      setReady(true);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);
  function dispatch(action: SquadAction) {
    const next = apply(squad, action);
    if (!ready) return squad;
    setSquad(next);
    if (sound) clickSound();
    if (
      next.assignments !== squad.assignments ||
      next.formation !== squad.formation
    ) {
      try {
        localStorage.setItem(
          lab ? 'glory.lab.v1' : 'glory.xi.v1',
          serialize(next),
        );
        warn('');
      } catch {
        warn('Squad storage unavailable. Changes last until refresh.');
      }
    }
    return next;
  }
  return { squad, dispatch, lab, warning, ...validate(squad) };
}
export type Manager = ReturnType<typeof useSquad>;
