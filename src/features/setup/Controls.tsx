import { Check, ChevronDown, Network, Volume2, Eye, Wind } from 'lucide-react';
import {
  countries,
  formations,
  leagues,
  eras,
  type Preferences,
} from './options';
export type Update = (patch: Partial<Preferences>) => void;
type Props = { prefs: Preferences; update: Update };
export function FormationPicker({ prefs, update }: Props) {
  return (
    <label className="picker" data-wide={prefs.formation.includes(' ')}>
      <Network size={18} />
      <select
        aria-label="Formation"
        value={prefs.formation}
        onChange={(e) =>
          update({ formation: e.target.value as Preferences['formation'] })
        }
      >
        {formations.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  );
}
export function Flag({ index }: { index: number }) {
  return (
    <span
      className={'flag country' + index}
      role="img"
      aria-label={countries[index]}
      title={leagues[index]}
    />
  );
}
export function Options({ prefs, update, setup }: { setup: boolean } & Props) {
  return (
    <>
      <fieldset>
        <legend>Formation</legend>
        <div className="choices">
          {formations.map((f) => (
            <button
              key={f}
              aria-pressed={prefs.formation === f}
              onClick={() => update({ formation: f })}
            >
              {f}
            </button>
          ))}
        </div>
      </fieldset>
      {setup &&
        (['leagues', 'eras'] as const).map((key) => {
          const selected = prefs[key];
          return (
            <fieldset key={key} className={key}>
              <legend>
                {key === 'eras' ? 'Historical eras' : 'League pool'}
              </legend>
              <div className="choices">
                {(key === 'eras' ? eras : leagues).map((item, i) => {
                  const on = selected.includes(item);
                  return (
                    <button
                      key={item}
                      disabled={on && selected.length === 1}
                      aria-pressed={on}
                      onClick={() =>
                        update({
                          [key]: on
                            ? selected.filter((x) => x !== item)
                            : [...selected, item],
                        })
                      }
                    >
                      {key === 'leagues' && <Flag index={i} />}
                      {item}
                      <Check
                        size={13}
                        style={{ visibility: on ? 'visible' : 'hidden' }}
                      />
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      {(
        [
          ['sound', 'Sound', Volume2],
          ['reduced', 'Reduce motion', Wind],
          ['ratings', 'Show player ratings', Eye],
        ] as const
      ).map(([key, title, Icon]) => (
        <button
          key={key}
          role="switch"
          aria-checked={prefs[key]}
          className="toggle"
          onClick={() => update({ [key]: !prefs[key] })}
        >
          <Icon size={18} />
          {title}
          <i />
        </button>
      ))}
    </>
  );
}
