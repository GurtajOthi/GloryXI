import { setTimeout as wait } from 'node:timers/promises';
import { existsSync, mkdirSync } from 'node:fs';
import { read, root } from '../squads/build.mts';
import { type Squad } from '../squads/policy.mts';
import { baseline } from './baseline.mts';
import { save } from '../pitch/client.mts';
const extra = process.argv.includes('--additional');
const langs = extra ? ['es', 'nl'] : ['de', 'fr'];
const dir = '.private-data/reconciliation/' + (extra ? 'extra/' : '');
mkdirSync(dir, { recursive: true });
const players = read<Squad[]>(
  root + 'checkpoints/' + baseline + '/catalogue.json',
).flatMap((s) => s.players);
const pending = [
  ...new Set(
    players
      .filter(
        (p) =>
          p.external &&
          (extra
            ? !p.primary || p.confidence === 'repeated'
            : p.member &&
              (!p.primary ||
                p.confidence === 'repeated' ||
                !p.secondary.length)),
      )
      .map((p) => p.external!)
      .filter((q) => !existsSync(dir + q + '.json')),
  ),
];
let budget = Number(process.argv[2] ?? 0);
if (!Number.isInteger(budget) || budget < 0 || budget > 140)
  throw Error('Invalid request budget');
async function query(api: string, params: Record<string, string>) {
  const u = new URL(api);
  u.search = new URLSearchParams({
    ...params,
    maxlag: '5',
    format: 'json',
    formatversion: '2',
  }).toString();
  while (budget-- > 0) {
    await wait(1200);
    const r = await fetch(u, {
      headers: {
        'User-Agent':
          'GloryXIResearch/1.0 (https://github.com/GurtajOthi/GloryXI)',
      },
      signal: AbortSignal.timeout(45000),
    });
    if (r.status === 429 || r.status >= 500) {
      const pause = Number(r.headers.get('retry-after') ?? 8);
      if (!(pause > 0 && pause <= 90)) throw Error('Provider paused');
      await wait(1000 * pause);
      continue;
    }
    if (!r.ok) throw Error('HTTP ' + r.status);
    const data = await r.json();
    if (data.error?.code === 'maxlag') {
      await wait(7000);
      continue;
    }
    if (data.error) throw Error('Provider rejected query');
    return data;
  }
  throw Error('Offline or budget reached');
}
while (pending.length) {
  const ids = pending.splice(0, extra ? 45 : 25);
  const { entities } = await query('https://www.wikidata.org/w/api.php', {
    action: 'wbgetentities',
    ids: ids.join('|'),
    props: 'sitelinks',
    sitefilter: langs.map((l) => l + 'wiki').join('|'),
  });
  const results = new Map<string, object[]>();
  for (const lang of langs) {
    const titles = ids
      .map((id) => entities[id]?.sitelinks?.[lang + 'wiki']?.title)
      .filter(Boolean);
    if (!titles.length) continue;
    const url = 'https://' + lang + '.wikipedia.org';
    const { query: response } = await query(url + '/w/api.php', {
      action: 'query',
      prop: 'pageprops|revisions',
      ppprop: 'wikibase_item',
      rvprop: 'ids|timestamp|content',
      rvslots: 'main',
      titles: titles.join('|'),
    });
    for (const page of response.pages) {
      const q = page.pageprops?.wikibase_item,
        r = page.revisions?.[0];
      if (!ids.includes(q) || !r || r.timestamp.slice(0, 10) > '2027-01-01')
        continue;
      const content = String(r.slots.main.content);
      const label = content
        .match(
          /^\s*\|\s*(?:position|poste|posición|posicion|positie|es positie)\s*=\s*(.+)$/im,
        )?.[1]
        ?.split(/<ref|<!--/i)[0]
        ?.replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1')
        .replace(/<br\s*\/?>/gi, ', ')
        .trim();
      if (!label || label.length > 125) continue;
      const items = results.get(q) ?? [];
      items.push({
        label,
        revision: r.timestamp,
        at: new Date().toISOString(),
        url: url + '/w/index.php?oldid=' + r.revid,
      });
      results.set(q, items);
    }
  }
  for (const id of ids) await save(dir + id + '.json', results.get(id) ?? []);
  console.log(pending.length, budget);
}
