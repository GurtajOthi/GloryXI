import { readFile } from 'node:fs/promises';
export const dynamic = 'force-dynamic';
export async function GET(request) {
  const query = new URL(request.url).searchParams;
  const id = query.get('player');
  const root =
    query.get('season') === 'normalized'
      ? '.private-data/normalization/'
      : query.get('season') === 'prior'
        ? '.private-data/prior/'
        : '.private-data/season/';
  if (!id || !/^[-a-zA-Z0-9_]{1,80}$/.test(id))
    return new Response(null, { status: 400 });
  try {
    const { key } = JSON.parse(await readFile(root + 'head.json', 'utf8'));
    if (!/^[0-9a-f]{64}$/.test(key) || key !== query.get('revision'))
      return new Response(null, { status: 409 });
    const profile = await readFile(
      root + key + '/profiles/' + id + '.json',
      'utf8',
    );
    return new Response(profile, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
