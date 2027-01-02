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
export async function GET() {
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
    return Response.json(
      { revision, current: key, prior: pins.previous, normalized, players },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
