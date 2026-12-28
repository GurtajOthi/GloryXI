'use client';
import { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  VolumeX,
  CircleHelp,
  Settings,
  UserRound,
  Menu,
  X,
  Trophy,
  ArrowRight,
  RefreshCw,
  LockKeyhole,
  CalendarDays,
  Swords,
  Medal,
  ChevronRight,
  Gamepad2,
  ShieldHalf,
  ChartNoAxesColumn,
} from 'lucide-react';
import { competitions } from '@/data/clubs/leagues';
import { brand } from '@/lib/brand';
import { BrandLogo } from '@/components/BrandLogo';
import { useSquad } from '@/features/squad/useSquad';
import { Pitch } from '@/features/setup/Pitch';
import {
  FormationPicker,
  Flag,
  Options,
  type Update,
} from '@/features/setup/Controls';
import {
  defaults,
  leagues,
  restore,
  storageKey,
} from '@/features/setup/options';
import { clickSound } from '@/features/setup/audio';

const modes = [
  {
    title: 'Daily Champions League',
    copy: 'Same draft. One attempt. A new challenge every day.',
    icon: CalendarDays,
  },
  {
    title: 'Beat My XI',
    copy: 'Challenge your friends with the same draft.',
    icon: Swords,
  },
  {
    title: '38-0-0',
    copy: 'Thirty-eight matches. Can you win them all?',
    icon: Medal,
  },
];
const titles = {
  setup: 'Draft setup',
  settings: 'Settings',
  help: 'How to play',
  menu: 'Menu',
  future: 'More modes',
};
type Panel = keyof typeof titles;
function Navigation({ close }: { close: () => void }) {
  return (
    <nav aria-label="Main">
      <a href="#play" aria-current="page" onClick={close}>
        <Gamepad2 />
        Play
      </a>
      {(
        [
          ['Daily', CalendarDays],
          ['Leaderboards', ChartNoAxesColumn],
          ['My Club', ShieldHalf],
        ] as const
      ).map(([label, Icon]) => (
        <span key={label}>
          <Icon />
          {label}
          <LockKeyhole aria-label="Coming soon" size={12} />
        </span>
      ))}
    </nav>
  );
}
function Mystery() {
  return (
    <svg className="mystery" viewBox="0 0 90 100" aria-hidden="true">
      <defs>
        <linearGradient id="steel" x2=".6" y2="1">
          <stop stopColor="#f2f7ff" />
          <stop offset=".48" stopColor="#8ba6cd" />
          <stop offset="1" stopColor="#4c6ba8" />
        </linearGradient>
      </defs>
      <path
        fill="url(#steel)"
        d="M45 2 85 15 81 59Q77 80 45 98 13 80 9 59L5 15Z"
      />
      <path
        fill="#152851"
        stroke="#071634"
        strokeWidth="3"
        d="M45 8 79 19 75 58Q71 77 45 91 19 77 15 58L11 19Z"
      />
      <path fill="#254681" d="M45 10 77 20 73 58Q69 75 45 89Z" />
      <path
        fill="#87acff"
        opacity=".18"
        d="M13 20 45 10 77 20 15 48ZM22 69 75 40 73 53 30 78Z"
      />
      <text
        x="45"
        y="67"
        textAnchor="middle"
        fill="url(#steel)"
        fontSize="62"
        fontFamily="Barlow Condensed"
        fontWeight="700"
      >
        ?
      </text>
    </svg>
  );
}
export default function Home() {
  const [settings, setPrefs] = useState(defaults);
  const manager = useSquad(settings.sound);
  const prefs = {
    ...settings,
    formation: manager.squad.formation as typeof defaults.formation,
  };
  const [panel, setPanel] = useState<Panel | null>(null);
  const [localOnly, setLocalOnly] = useState(false);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    setPrefs(restore());
  }, []);
  useEffect(() => {
    if (panel) box.current?.showModal();
  }, [panel]);
  const update: Update = (patch) => {
    if (patch.formation) {
      const result = manager.dispatch({
        type: 'CHANGE_FORMATION',
        formation: patch.formation,
      });
      if (result.formation !== patch.formation) return;
    }
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setLocalOnly(false);
    } catch {
      setLocalOnly(true);
    }
    if (next.sound && !patch.formation) clickSound();
  };
  function open(key: Panel) {
    if (prefs.sound) clickSound();
    setPanel(key);
  }
  function close() {
    box.current?.close();
    setPanel(null);
  }
  const controls = { prefs, update };
  const Sound = prefs.sound ? Volume2 : VolumeX;
  return (
    <div className="app" data-reduced={prefs.reduced} id="play">
      <header>
        <div className="wrap bar">
          <BrandLogo />
          <Navigation close={close} />
          <div className="actions">
            <button
              aria-label="Sound"
              title={prefs.sound ? 'Mute sound' : 'Enable sound'}
              aria-pressed={prefs.sound}
              onClick={() => update({ sound: !prefs.sound })}
            >
              <Sound />
            </button>
            <button
              aria-label="Help"
              title="How to play"
              onClick={() => open('help')}
            >
              <CircleHelp />
            </button>
            <button
              aria-label="Settings"
              title="Settings"
              onClick={() => open('settings')}
            >
              <Settings />
            </button>
            <span className="guest">
              <UserRound />
              Guest
            </span>
            <button
              className="menu"
              aria-label="Menu"
              onClick={() => open('menu')}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="arena wrap">
          <section className="intro">
            <div className="eyebrow">
              <Trophy size={18} />
              Champions League
            </div>
            <h1 className="display">
              Road to <em>Glory</em>
            </h1>
            <p>Draft your dream XI and conquer Europe.</p>
          </section>
          <div className="squad">
            <div className="score">
              <FormationPicker {...controls} />
              <div className="count">
                {manager.complete ? 'XI complete' : 'Draft progress'}{' '}
                <strong>
                  {manager.count} <span>/ 11</span>
                </strong>
                <div className="ticks">
                  {Array.from({ length: 11 }, (_, i) => (
                    <i key={i} data-active={i < manager.count} />
                  ))}
                </div>
              </div>
            </div>
            <Pitch
              formation={prefs.formation}
              manager={manager}
              ratings={prefs.ratings}
            />
          </div>
          <section className="draft" aria-label="Draft controls">
            <div className="reveal">
              <Mystery />
              <div>
                <small>Club draw</small>
                <h2>Draw coming soon</h2>
              </div>
              <span className="reroll" title="Available when drafting launches">
                <RefreshCw size={16} />
                Rerolls <LockKeyhole size={13} />
              </span>
            </div>
            <button className="primary" onClick={() => open('setup')}>
              Set up draft <ArrowRight />
            </button>
            <div className="pool">
              <div className="flags">
                {leagues.map(
                  (l, i) =>
                    prefs.leagues.includes(l) && <Flag index={i} key={l} />,
                )}
              </div>
              <span>
                {prefs.leagues.length}{' '}
                {prefs.leagues.length === 1 ? 'league' : 'leagues'} <b>·</b>{' '}
                {competitions
                  .filter((l) => prefs.leagues.includes(l.name))
                  .reduce((sum, l) => sum + l.count, 0)}{' '}
                clubs
              </span>
            </div>
          </section>
        </div>
        <section className="wrap modes">
          <div className="label">
            <h2>Coming soon</h2>
            <i />
            <button onClick={() => open('future')}>
              More modes <ChevronRight size={15} />
            </button>
          </div>
          <div className="modeRow">
            {modes.map(({ icon: Icon, title, copy }) => (
              <article key={title}>
                <Icon />
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="wrap">{brand.tagline}</footer>
      <dialog
        ref={box}
        aria-labelledby="panel-title"
        onCancel={close}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {panel && (
          <div className="sheet">
            <div className="top">
              <h2 id="panel-title" className="display">
                {titles[panel]}
              </h2>
              <button aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            <div className="body">
              {panel === 'menu' && (
                <>
                  <Navigation close={close} />
                  <p>Locked destinations are coming soon.</p>
                </>
              )}
              {panel === 'help' && (
                <>
                  <p>
                    Setup is available now. Here’s how Road to Glory — Modern
                    will work when drafting launches.
                  </p>
                  <ol>
                    {[
                      'Choose your formation.',
                      'Draw a current club from your selected leagues.',
                      'Pick one eligible player from its current squad.',
                      'Complete your starting XI.',
                      'Enter the Champions League.',
                      'Survive the knockout rounds.',
                      'Lift the trophy.',
                    ].map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </>
              )}
              {panel === 'future' && (
                <>
                  <p>Coming soon</p>
                  <ul>
                    {[
                      ...modes.map((m) => m.title),
                      'Blind Draft',
                      'Hardcore',
                      'Budget Challenge',
                      'Weekly Events',
                      'Private Tournaments',
                    ].map((m) => (
                      <li key={m}>
                        <LockKeyhole size={15} />
                        {m}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {panel === 'setup' && (
                <>
                  <div className="modeName">
                    <Trophy size={18} />
                    Road to Glory <small>Modern</small>
                  </div>
                  <p>
                    Save your setup now. Club draws and player picks are in
                    development.
                  </p>
                  <div className="mini">
                    <Pitch formation={prefs.formation} />
                  </div>
                </>
              )}
              {(panel === 'settings' || panel === 'setup') && (
                <>
                  {manager.squad.message.startsWith('Cannot fit') && (
                    <p role="alert">{manager.squad.message}</p>
                  )}
                  <Options {...controls} setup={panel === 'setup'} />
                  <p role="status">
                    {localOnly
                      ? 'Storage unavailable. Changes last until refresh.'
                      : 'Changes saved automatically on this device.'}
                  </p>
                </>
              )}
            </div>
            <button className="primary done" onClick={close}>
              Done
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
