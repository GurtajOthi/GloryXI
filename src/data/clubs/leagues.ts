export const season = '2026-27';
export const previous = '2025-26';
export const revision = 'd2e7f3a19cc33c927bc094a6206e6251475cfa20';
export const verifiedAt = '2026-12-27T17:17:00Z';
export const competitions = [
  {
    id: 'eng-1',
    code: 'EPL',
    name: 'Premier League',
    official: 'Premier League',
    country: 'England',
    countryCode: 'GB-ENG',
    count: 20,
    accent: '#bb9bff',
    file: 'en',
    sourceName: 'English Premier League',
    evidence:
      'https://www.premierleague.com/en/news/4673099/the-202627-premier-league-season-officially-starts/',
  },
  {
    id: 'esp-1',
    code: 'LALIGA',
    name: 'La Liga',
    official: 'LALIGA EA SPORTS',
    country: 'Spain',
    countryCode: 'ES',
    count: 20,
    accent: '#ff786c',
    file: 'es',
    sourceName: 'Spain Primera División',
    evidence:
      'https://www.laliga.com/noticias/laliga-da-la-bienvenida-a-los-siete-clubes-ascendidos-para-la-temporada-2026-27',
  },
  {
    id: 'ita-1',
    code: 'SERIEA',
    name: 'Serie A',
    official: 'Serie A Enilive',
    country: 'Italy',
    countryCode: 'IT',
    count: 20,
    accent: '#67adff',
    file: 'it',
    sourceName: 'Italian Serie A',
    evidence:
      'https://en.legaseriea.it/serie-a/news/looking-forward-to-the-2026-27-serie-a-fixture-list',
  },
  {
    id: 'deu-1',
    code: 'BUNDESLIGA',
    name: 'Bundesliga',
    official: 'Bundesliga',
    country: 'Germany',
    countryCode: 'DE',
    count: 18,
    accent: '#ff687b',
    file: 'de',
    sourceName: 'Deutsche Bundesliga',
    evidence:
      'https://www.bundesliga.com/en/bundesliga/news/what-s-new-2026-27-germany-s-top-flight-rules-match-ball-name-37628',
  },
  {
    id: 'fra-1',
    code: 'LIGUE1',
    name: 'Ligue 1',
    official: 'Ligue 1 McDonald’s',
    country: 'France',
    countryCode: 'FR',
    count: 18,
    accent: '#abef64',
    file: 'fr',
    sourceName: 'French Ligue 1',
    evidence:
      'https://www.lfp.fr/assets/L1_MD_2627_CALENDRIER_SOMBRE_920e8f5afd.pdf',
  },
].map((l) => ({ ...l, season, tier: 1, active: true, verifiedAt }));
export type Competition = (typeof competitions)[number];
export const fixtureUrl = (league: Competition, year: string) =>
  `https://raw.githubusercontent.com/openfootball/football.json/${revision}/${year}/${league.file}.1.json`;
