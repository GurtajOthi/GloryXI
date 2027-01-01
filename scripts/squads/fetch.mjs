import { roster } from '../players/wikipedia.mjs';
import { catalogue } from '../../src/data/clubs/catalogue.ts';
import { save, fileFor } from '../pitch/client.mts';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { parseArgs } from 'node:util';
const { values: v } = parseArgs({
  options: {
    league: { type: 'string' },
    club: { type: 'string' },
    budget: { type: 'string', default: '0' },
  },
});
const root = '.private-data/modern/';
for (const sub of ['lists', 'profiles'])
  mkdirSync(root + sub, { recursive: true });
let budget = Number(v.budget);
if (!Number.isSafeInteger(budget) || budget < 0 || budget > 300)
  throw Error('Invalid budget');
const take = () => {
  if (!budget--) throw Error('Budget exhausted');
};
const clean = (s) =>
  s
    ?.split(/<ref|<!--|{{efn/i)[0]
    .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/<br\s*\/?\s*>/gi, ', ')
    .replace(/''/g, '')
    .trim() || null;
function facts(p) {
  const rev = p.revisions?.[0],
    s = rev?.slots.main.content || '';
  const field = (key) =>
    clean(
      s.match(new RegExp('^\\s*\\|\\s*' + key + '\\s*=\\s*(.*)$', 'im'))?.[1],
    );
  const birth = field('birth_date')?.match(
    /\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})/,
  );
  const height = field('height')?.match(/(1\.\d\d|2\.\d\d)\s*(?:\|| )m\b/i);
  return {
    at: new Date().toISOString(),
    url: rev ? 'https://en.wikipedia.org/w/index.php?oldid=' + rev.revid : null,
    title: p.title,
    qid: p.pageprops?.wikibase_item ?? null,
    full: field('full_name'),
    name: field('name'),
    born: birth
      ? birth
          .slice(1)
          .map((n) => n.padStart(2, '0'))
          .join('-')
      : null,
    height: height ? Math.round(Number(height[1]) * 100) : null,
    position: field('position'),
    team: field('current_club'),
    number: field('clubnumber'),
  };
}
async function profiles(links) {
  const titles = links.map((l) =>
    decodeURIComponent(l.split('/wiki/')[1]).replaceAll('_', ' '),
  );
  const u = new URL('https://en.wikipedia.org/w/api.php');
  u.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    redirects: '1',
    prop: 'pageprops|revisions',
    ppprop: 'wikibase_item',
    rvprop: 'ids|content',
    rvslots: 'main',
    titles: titles.join('|'),
    maxlag: '5',
  });
  for (let i = 0; i < 3; i++) {
    take();
    await wait(1200);
    const r = await fetch(u, {
      headers: {
        'User-Agent':
          'GloryXIResearch/1.0 (https://github.com/GurtajOthi/GloryXI)',
      },
      signal: AbortSignal.timeout(40000),
    });
    if (r.status === 429 || r.status >= 500) {
      const delay = Number(r.headers.get('retry-after') || 5 * 2 ** i);
      if (!Number.isFinite(delay) || delay > 90) throw Error('Provider paused');
      await wait(1000 * delay);
      continue;
    }
    if (!r.ok) throw Error('HTTP ' + r.status);
    const data = await r.json();
    if (data.error?.code === 'maxlag') {
      await wait(6000);
      continue;
    }
    const q = data.query;
    if (!q) throw Error('No result');
    for (const [idx, link] of links.entries()) {
      let title = titles[idx];
      for (const alias of [...(q.normalized || []), ...(q.redirects || [])])
        if (alias.from === title) title = alias.to;
      const p = q.pages.find((p) => p.title === title);
      if (p?.revisions)
        await save(root + 'profiles/' + fileFor(link), facts(p));
    }
    return;
  }
  throw Error('Retries exhausted');
}
const clubs = catalogue.filter(
  (c) =>
    (!v.league || c.leagueId === v.league) && (!v.club || v.club === c.code),
);
if (!clubs.length) throw Error('Unknown selection');
for (const league of new Set(clubs.map((c) => c.leagueId))) {
  const links = new Set();
  for (const c of clubs.filter((c) => c.leagueId === league)) {
    const file = root + 'lists/' + c.code + '.json';
    try {
      if (!existsSync(file)) {
        take();
        const r = await roster(c.code);
        if (!r.rows.length) throw Error('Empty list');
        await save(file, r);
      }
      const rows = JSON.parse(readFileSync(file)).rows;
      for (const r of rows)
        if (
          r.link &&
          !r.link.includes('?') &&
          !existsSync(root + 'profiles/' + fileFor(r.link))
        )
          links.add(r.link);
      console.log(c.code, rows.length);
    } catch (e) {
      console.log(c.code, e.message);
      if (!budget || e.message.includes('paused')) throw e;
    }
  }
  const pending = [...links];
  while (pending.length) {
    try {
      await profiles(pending.splice(0, 25));
    } catch (e) {
      console.log(league, e.message);
      if (budget <= 0 || e.message.includes('paused')) throw e;
    }
  }
  console.log('Completed', league, new Date().toISOString());
}
