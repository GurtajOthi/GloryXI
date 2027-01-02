import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { evaluateRoster } from '@/features/builder/roster';
export const dynamic = 'force-dynamic';
// Explicit allowlist for private evaluation. Never follow a mutable active head.
const revision =
  'ef812f009a0c72b6c5fb305dd9a3f3fe9b128b54927c97824d5ecb8def59607b';
const normalized =
  '0931f17efe533660f27c0fce139746c56fb7dcd51aaaaa35577291538f254c91';
async function checked(path, hash) {
  const bytes = await readFile('.private-data/' + path);
  if (createHash('sha256').update(bytes).digest('hex') !== hash)
    throw Error('Checkpoint mismatch');
  return JSON.parse(bytes);
}
let cached;
async function prepare() {
  try {
    const { inputs, pins } = await checked(
      'normalization/' + normalized + '/manifest.json',
      normalized,
    );
    if (pins.roster !== revision) throw Error();
    const roster = await checked(
      'normalization/sources/roster.json',
      inputs['roster.json'],
    );
    const { index, key, pin } = JSON.parse(
      await readFile(
        '.private-data/season/' + pins.current + '/revision.json',
        'utf8',
      ),
    );
    if (key !== pins.current || pin !== revision) throw Error();
    const players = evaluateRoster(
      roster.flatMap((c) => c.players.filter((p) => p.identity)),
      revision,
      index,
    );
    if (players.length !== 2286) throw Error();
    const stats = players.filter((p) => p.apps);
    for (let i = 0; i < stats.length; i += 32) {
      await Promise.all(
        stats.slice(i, i + 32).map(async (p) => {
          const games = await readFile(
            '.private-data/season/' + key + '/profiles/' + p.id + '.json',
            'utf8',
          )
            .then(JSON.parse)
            .catch(() => null);
          if (!Array.isArray(games)) return;
          for (const stat of ['goals', 'assists']) {
            p[stat] =
              games.length === p.apps &&
              games.every((g) => Number.isFinite(g.stats[stat]))
                ? games.reduce((n, g) => n + g.stats[stat], 0)
                : null;
          }
        }),
      );
    }
    return {
      revision,
      current: key,
      prior: pins.previous,
      normalized,
      players,
    };
  } catch {
    return null;
  }
}
export async function GET() {
  cached ??= prepare();
  const data = await cached;
  if (!data) {
    cached = undefined;
    return new Response(null, { status: 503 });
  }
  return Response.json(data, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
