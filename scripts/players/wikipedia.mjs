// Only adapted facts are cached. JSDOM does not load subresources or run scripts.
import { JSDOM } from 'jsdom';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import { findClub } from '../../src/data/clubs/catalogue.ts';
const folder = '.private-data/pilot';
const tidy = (node) =>
  node?.textContent
    .replace(/\[.*?\]/g, '')
    .replace(/\s+/g, ' ')
    .trim() || null;
async function page(url) {
  if (new URL(url).origin !== 'https://en.wikipedia.org')
    throw Error('Unexpected host');
  for (let i = 0; i < 3; i++) {
    await pause(1050);
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'GloryXIResearch/1.0 (https://github.com/GurtajOthi/GloryXI)',
      },
      signal: AbortSignal.timeout(30000),
    });
    if (response.status === 429 || response.status >= 500) {
      const wait = Number(response.headers.get('retry-after') || 2 ** (i + 2));
      if (!Number.isFinite(wait) || wait > 90)
        throw Error('Paused by source. Retry later.');
      await pause(wait * 1000);
      continue;
    }
    if (!response.ok) throw Error('Wikipedia HTTP ' + response.status);
    const html = await response.text();
    const revision = html.match(/"wgRevisionId":(\d+)/)?.[1];
    if (!revision) throw Error('Missing attribution revision');
    const dom = new JSDOM(html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ''), {
      url,
    });
    return {
      dom,
      d: dom.window.document,
      source: {
        url: 'https://en.wikipedia.org/w/index.php?oldid=' + revision,
        at: new Date().toISOString(),
      },
    };
  }
  throw Error('Retry budget exhausted');
}
async function save(path, data) {
  await writeFile(path + '.tmp', JSON.stringify(data, null, 2));
  await rename(path + '.tmp', path);
}
async function cached(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
}
export async function roster(code) {
  const { dom, d, source } = await page(findClub(code).reference);
  try {
    const first = d.querySelector('table.football-squad');
    const group = first?.parentElement.closest('table');
    const tables = group
      ? [...group.querySelectorAll('table.football-squad')]
      : [];
    if (tables.length !== 2)
      throw Error('Review first-team table layout ' + code);
    const rows = tables
      .flatMap((t) => [...t.rows].slice(1))
      .map((row) => {
        const [number, group, nation, player] = row.cells;
        const name =
          tidy(player.querySelector('.fn')) || tidy(player)?.split(' (')[0];
        const link = player.querySelector('.fn a, a[href*="/wiki/"]');
        const note = tidy(player)?.slice(name.length).trim() || null;
        if (!name || !['GK', 'DF', 'MF', 'FW'].includes(tidy(group)))
          throw Error('Invalid squad row');
        return {
          number: Number(tidy(number)) || null,
          group: tidy(group),
          nation: tidy(nation),
          name,
          note,
          link: link?.href.startsWith('https://en.wikipedia.org/wiki/')
            ? link.href.split('#')[0]
            : null,
        };
      });
    return { code, source, rows };
  } finally {
    dom.window.close();
  }
}
async function bio(url) {
  const { dom, d, source } = await page(url);
  try {
    const box = d.querySelector('.infobox');
    for (const br of box?.querySelectorAll('br') || []) br.replaceWith(', ');
    const field = (pattern) =>
      tidy(
        [...(box?.rows || [])]
          .find((r) => pattern.test(tidy(r.querySelector('th')) || ''))
          ?.querySelector('td'),
      );
    const qid = d.querySelector('#t-wikibase a')?.href.match(/Q\d+$/)?.[0];
    return {
      source,
      qid,
      full: field(/^Full\s*name/i),
      born: tidy(box?.querySelector('.bday')),
      position: field(/^Position/),
      team: field(/^Current team/),
      number: field(/^Number$/),
    };
  } finally {
    dom.window.close();
  }
}
export async function acquire(codes, refresh = false) {
  await mkdir(folder, { recursive: true });
  for (const code of codes) {
    if (!['ARS', 'BAR', 'UDI', 'BVB', 'LMS'].includes(code))
      throw Error('Outside pilot');
    const file = folder + '/' + code + '.json';
    let data = await cached(file);
    if (refresh || !data) data = await roster(code);
    await save(file, data);
    console.log(code, data.rows.length);
  }
  for (const code of codes) {
    const file = folder + '/' + code + '.json',
      data = await cached(file);
    for (const row of data.rows) {
      if (!row.link || row.bio || row.link.includes('?') || row.unavailable)
        continue;
      try {
        row.bio = await bio(row.link);
      } catch (e) {
        if (e.message !== 'Wikipedia HTTP 404') throw e;
        row.unavailable = true;
      }
      await save(file, data);
    }
    console.log(code, 'profile pass finished');
  }
}

// Identity and career role hints only. Never infer membership from P54.
export async function supplement(codes, refresh = false) {
  for (const code of codes) {
    const path = folder + '/' + code + '.wd.json';
    if (!refresh && (await cached(path))) continue;
    const data = await cached(folder + '/' + code + '.json');
    const ids = data.rows
      .map((r) => r.bio?.qid)
      .filter((id) => /^Q[1-9]\d*$/.test(id));
    if (!ids.length) throw Error('No linked identities');
    const url = new URL('https://query.wikidata.org/sparql');
    url.searchParams.set('format', 'json');
    url.searchParams.set(
      'query',
      'SELECT DISTINCT ?p ?posLabel ?born WHERE {VALUES ?p { ' +
        ids.map((id) => 'wd:' + id).join(' ') +
        ' } OPTIONAL{?p wdt:P413 ?pos} OPTIONAL{?p wdt:P569 ?born} SERVICE wikibase:label{bd:serviceParam wikibase:language "en".}}',
    );
    await pause(1100);
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'GloryXIResearch/1.0 (https://github.com/GurtajOthi/GloryXI)',
      },
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok)
      throw Error('Wikidata ' + res.status + '. Retry later with --fetch');
    const out = {};
    for (const row of (await res.json()).results.bindings) {
      const id = row.p.value.split('/').pop();
      if (!ids.includes(id)) throw Error('Unexpected Wikidata identity');
      (out[id] ??= []).push([
        row.posLabel?.value ?? null,
        row.born?.value.slice(0, 10) ?? '',
      ]);
    }
    await save(path, out);
  }
}
