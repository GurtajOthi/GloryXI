import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
const routes = await readFile('.next/server/app-paths-manifest.json', 'utf8');
if (routes.includes('/dev/clubs'))
  throw Error('Development route in production');
for (const path of ['.next/static', '.next/server']) {
  for (const name of await readdir(path, { recursive: true })) {
    if (!name.endsWith('.js')) continue;
    const content = await readFile(join(path, name), 'utf8');
    if (
      [
        'Search clubs',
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
