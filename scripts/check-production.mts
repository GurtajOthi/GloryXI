import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
const routes = await readFile('.next/server/app-paths-manifest.json', 'utf8');
if (
  routes.includes('/dev/squad') ||
  routes.includes('/dev/clubs') ||
  routes.includes('/dev/players')
)
  throw Error('Development route in production');
for (const path of ['.next/static', '.next/server']) {
  for (const name of await readdir(path, { recursive: true })) {
    if (!name.endsWith('.js')) continue;
    const content = await readFile(join(path, name), 'utf8');
    if (
      [
        'glory.private-xi.v1',
        '/dev/squad/pool',
        'Performance pilot',
        'Compare last five with previous five',
        '.private-data/prior',
        'Position percentiles',
        '.private-data/normalization',
        'Performance period',
        'Pin for comparison',
        '.private-data/season',
        '/dev/players/stats',
        '.private-data/performance',
        'Player performance',
        'Search clubs',
        'Squad room',
        'pilot/explorer.json',
        'modern/explorer.json',
        'Experimental fit',
        'squad-reconciliation',
        '.private-data/reconciliation',
        'squad_reviews',
        '.private-data/modern',
        'Search players',
        'pilot_observations',
        'PITCH_API_KEY',
        'api.pitchapi.dev/v1',
        '.private-data/pitch',
        'Newly promoted',
        'c080","leagueId',
        '2026-27.json',
        'Reial Club Deportiu Espanyol',
      ].some((s) => content.includes(s))
    )
      throw Error('Explorer content in ' + name);
  }
}
console.log('No club preview route or catalogue in production bundles');
