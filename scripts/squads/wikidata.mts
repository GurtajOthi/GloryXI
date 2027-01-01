import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { save, record, list } from '../pitch/client.mts';
import { setTimeout as wait } from 'node:timers/promises';
const root = '.private-data/modern/';
mkdirSync(root + 'wd', { recursive: true });
const ids = new Set<string>();
for (const f of readdirSync(root + 'profiles')) {
  const q = JSON.parse(readFileSync(root + 'profiles/' + f, 'utf8')).qid;
  if (/^Q[1-9]\d*$/.test(q) && !existsSync(root + 'wd/' + q + '.json'))
    ids.add(q);
}
const pending = [...ids];
let budget = Number(process.argv[2] || 0);
if (!Number.isSafeInteger(budget) || budget < 0 || budget > 50)
  throw Error('Invalid budget');
while (pending.length && budget-- > 0) {
  const batch = pending.splice(0, 75);
  const q = new URL('https://query.wikidata.org/sparql');
  q.searchParams.set('format', 'json');
  q.searchParams.set(
    'query',
    'SELECT DISTINCT ?p ?roleLabel ?birth WHERE {VALUES ?p { ' +
      batch.map((x) => 'wd:' + x).join(' ') +
      ' } OPTIONAL{?p wdt:P413 ?role} OPTIONAL{?p wdt:P569 ?birth} SERVICE wikibase:label{bd:serviceParam wikibase:language "en".}}',
  );
  await wait(1500);
  const res = await fetch(q, {
    headers: {
      'User-Agent':
        'GloryXIResearch/1.0 (https://github.com/GurtajOthi/GloryXI)',
    },
    signal: AbortSignal.timeout(50000),
  });
  if (!res.ok) throw Error('Wikidata HTTP ' + res.status);
  const rows = list(record(record(await res.json()).results).bindings);
  for (const id of batch) {
    const subset = rows.filter((x) =>
      String(record(x.p).value).endsWith('/' + id),
    );
    if (subset.length)
      await save(root + 'wd/' + id + '.json', {
        at: new Date().toISOString(),
        roles: [
          ...new Set(
            subset
              .map((x) => x.roleLabel && record(x.roleLabel).value)
              .filter(Boolean),
          ),
        ],
        dates: [
          ...new Set(
            subset
              .map((x) => x.birth && String(record(x.birth).value).slice(0, 10))
              .filter(Boolean),
          ),
        ],
      });
  }
  console.log('Checked', batch.length, rows.length);
}
