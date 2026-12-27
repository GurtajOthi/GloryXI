import { layouts, type FormationId } from '@/engine/formations';
export type Formation = FormationId;
export const formations = layouts.map((f) => f.id);
export const leagues = [
  'Premier League',
  'La Liga',
  'Serie A',
  'Bundesliga',
  'Ligue 1',
];
export const countries = ['England', 'Spain', 'Italy', 'Germany', 'France'];
export const eras = ['1990s', '2000s', '2010s', '2020s'];
export type Preferences = {
  formation: Formation;
  leagues: string[];
  eras: string[];
  sound: boolean;
  reduced: boolean;
  ratings: boolean;
};
export const defaults: Preferences = {
  formation: '4-3-3',
  leagues,
  eras,
  sound: false,
  reduced: false,
  ratings: true,
};
export const storageKey = 'road-to-glory.setup.v1';
export function restore(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (!value || !formations.includes(value.formation)) return defaults;
    const pool = (list: string[], saved: unknown) => {
      const valid = list.filter(
        (item) => Array.isArray(saved) && saved.includes(item),
      );
      return valid.length ? valid : list;
    };
    return {
      formation: value.formation,
      leagues: pool(leagues, value.leagues),
      eras: pool(eras, value.eras),
      sound: value.sound === true,
      reduced: value.reduced === true,
      ratings: value.ratings !== false,
    };
  } catch {
    return defaults;
  }
}
