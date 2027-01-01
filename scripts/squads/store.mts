import { type PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fingerprint } from '../players/reconcile.mts';
import { season } from '../../src/data/clubs/leagues.ts';
import { findClub } from '../../src/data/clubs/catalogue.ts';
import { reconcile, type Squad } from './policy.mts';
export async function init(db: PGlite) {
  await db.exec(await readFile('db/migrations/004_squad_reviews.sql', 'utf8'));
}
export async function state(db: PGlite) {
  return (
    await db.query<{ id: string; data: Squad[] }>(
      'select id,data from squad_reviews join squad_head on review_id=id where squad_head.season_id=$1',
      [season],
    )
  ).rows[0];
}
export async function commit(
  db: PGlite,
  changes: Squad[],
  rollback?: string,
  dry = false,
) {
  const outcome = await db.transaction(async (tx) => {
    await tx.exec('lock table squad_head in exclusive mode');
    const get = async (id?: string) =>
      (
        await tx.query<{ data: Squad[] }>(
          'select data from squad_reviews where season_id=$1 and id=' +
            (id
              ? '$2'
              : '(select review_id from squad_head where season_id=$1)'),
          id ? [season, id] : [season],
        )
      ).rows[0]?.data;
    const previous = await get(rollback);
    if (rollback && !previous) throw Error('Unknown revision');
    const byClub = new Map((previous ?? []).map((r) => [r.code, r]));
    if (new Set(changes.map((c) => c.code)).size !== changes.length)
      throw Error('Repeated club');
    const known = new Map<string, string>(),
      reverse = new Map<string, string>();
    const keys = await tx.query<{
      provider: string;
      external_id: string;
      player_id: string;
    }>(
      "select provider,external_id,player_id from squad_keys union select source_id,external_id,player_id from external_ids where kind='player'",
    );
    for (const k of keys.rows) {
      known.set(k.provider + k.external_id, k.player_id);
      reverse.set(k.provider + k.player_id, k.external_id);
    }
    for (const s of structuredClone(changes)) {
      const c = findClub(s.code);
      if (
        !c ||
        c.code !== s.code ||
        !s.players.length ||
        s.sourceCount !== s.players.length ||
        s.publication !== 'blocked' ||
        !(
          await tx.query(
            "select 1 from club_seasons where club_id=$1 and season_id=$2 and league_id=$3 and status='participating'",
            [c.id, season, c.leagueId],
          )
        ).rows.length
      )
        throw Error('Invalid club batch');
      const source = 'enwiki-' + fingerprint(s.source);
      await tx.query(
        "insert into sources values($1,'Wikipedia',$2,$3,'CC BY-SA 4.0','Wikipedia contributors','pending',true,false) on conflict do nothing",
        [source, s.source.url, s.source.at],
      );
      for (const p of s.players) {
        if (
          p.clubId !== c.id ||
          p.season !== season ||
          p.leagueId !== c.leagueId ||
          p.publication !== false ||
          p.gameplay !== p.ready ||
          (p.member && p.departed) ||
          (p.external !== null && !/^Q[1-9]\d*$/.test(p.external)) ||
          (p.pitch !== null && !/^p_\w{6}$/.test(p.pitch)) ||
          (p.identity &&
            !p.external &&
            !p.pitch &&
            p.id.startsWith('pending-')) ||
          !p.name.trim() ||
          (p.ready && (!p.member || !p.primary)) ||
          (p.member && !p.identity)
        )
          throw Error('Invalid squad observation');
        if (!p.identity) continue;
        const refs = [
          ['wikidata', p.external],
          ['pitchapi', p.pitch],
          ['profile', p.officialId ?? null],
        ].filter((v): v is [string, string] => !!v[1]);
        const ids = new Set(
          refs
            .map(([provider, value]) => known.get(provider + value))
            .filter(Boolean),
        );
        if (
          !p.id.startsWith('profile-') &&
          !p.id.startsWith('wd-') &&
          !p.id.startsWith('pa-')
        )
          ids.add(p.id);
        const id = [...ids][0] ?? randomUUID();
        if (
          ids.size > 1 ||
          refs.some(
            ([provider, value]) =>
              reverse.has(provider + id) &&
              reverse.get(provider + id) !== value,
          )
        ) {
          p.conflict = true;
          p.identity = p.member = p.ready = p.gameplay = false;
          p.review.push('Conflicting external IDs');
          continue;
        }
        p.id = id;
        await tx.query(
          'insert into players(id,full_name,display_name,short_name,nationalities,born,source_id) values($1,$2,$3,$4,$5,$6,$7) on conflict do nothing',
          [id, p.full ?? p.name, p.name, p.short, p.nations, p.born, source],
        );
        for (const [provider, value] of refs) {
          await tx.query(
            'insert into squad_keys values($1,$2,$3) on conflict do nothing',
            [provider, value, id],
          );
          known.set(provider + value, id);
          reverse.set(provider + id, value);
        }
      }
      byClub.set(s.code, s);
    }
    const data = rollback
      ? previous!
      : reconcile(
          [...byClub.values()].sort((a, b) => a.code.localeCompare(b.code)),
        );
    const id =
      rollback ??
      fingerprint(
        JSON.parse(
          JSON.stringify(data, (_, v) =>
            v && typeof v === 'object' && !Array.isArray(v)
              ? Object.fromEntries(
                  Object.entries(v).sort(([a], [b]) =>
                    a.localeCompare(b, 'en'),
                  ),
                )
              : v,
          ),
        ),
      );
    if (!data.length) throw Error('Empty snapshot');
    await tx.query(
      'insert into squad_reviews(id,season_id,data) values($1,$2,$3) on conflict do nothing',
      [id, season, JSON.stringify(data)],
    );
    await tx.query(
      'insert into squad_head values($1,$2) on conflict(season_id) do update set review_id=excluded.review_id',
      [season, id],
    );
    if (dry) await tx.rollback();
    return { id, data };
  });
  return outcome;
}
