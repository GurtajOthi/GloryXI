import type { PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { migrate, importClubs } from '../../src/server/data/importClubs.ts';
import { findClub } from '../../src/data/clubs/catalogue.ts';
import { season } from '../../src/data/clubs/leagues.ts';
import type { SquadReport } from '../../src/features/players/model.ts';
import { fingerprint } from './reconcile.mts';
export async function prepare(db: PGlite) {
  await migrate(db);
  if (
    !(
      await db.query("SELECT 1 FROM club_snapshots WHERE id='clubs-2026-27-v1'")
    ).rows.length
  )
    await importClubs(db);
  if (
    !(await db.query("select 1 from pg_tables where tablename='pilot_batches'"))
      .rows.length
  )
    await db.exec(await readFile('db/migrations/003_pilot.sql', 'utf8'));
}
export type Spell = {
  id: string;
  playerId: string;
  clubId: string;
  starts: string;
  loan: boolean;
  shirt: number | null;
  sourceId: string;
};
// Reserved for explicitly dated evidence. Current squad tables do not supply it.
export async function register(db: PGlite, spell: Spell, endOnly = false) {
  return db.transaction(async (tx) => {
    const { id, playerId, clubId, starts, loan, shirt, sourceId } = spell;
    const current = (
      await tx.query<{
        id: string;
        club_id: string;
        starts: string;
        loan: boolean;
        shirt: number | null;
      }>(
        'select id,club_id,starts::text,loan,shirt from registrations where player_id=$1 and active for update',
        [playerId],
      )
    ).rows[0];
    if (endOnly && current?.club_id !== clubId)
      throw Error('Invalid departure');
    if (!endOnly && current?.id === id) {
      if (
        current.club_id !== clubId ||
        current.starts !== starts ||
        current.loan !== loan ||
        current.shirt !== shirt
      )
        throw Error('Conflicting registration');
      return;
    }
    if (current)
      await tx.query(
        'update registrations set active=false,ends=$1 where id=$2',
        [starts, current.id],
      );
    if (!endOnly)
      await tx.query(
        'insert into registrations values ($1,$2,$3,$4,$5,null,true,$6,$7,$8)',
        [id, playerId, clubId, season, starts, loan, shirt, sourceId],
      );
  });
}
export async function stage(
  db: PGlite,
  items: { report: SquadReport; evidence: unknown }[],
) {
  return db.transaction(async (tx) => {
    const result: SquadReport[] = [];
    const requested = new Set<string>();
    for (const item of items) {
      const r = structuredClone(item.report);
      const club = findClub(r.code);
      if (
        !club ||
        !r.checked ||
        !r.official ||
        r.rejected.length ||
        r.duplicates ||
        !r.players.length ||
        r.players.length !== r.sourceCount ||
        r.publication !== 'blocked' ||
        requested.has(club.id)
      )
        throw Error('Invalid or unreviewed batch ' + r.code);
      requested.add(club.id);
      const valid = await tx.query(
        "select 1 from club_seasons cs join clubs c on c.id=cs.club_id join seasons s on s.id=cs.season_id where cs.club_id=$1 and cs.league_id=$2 and cs.season_id=$3 and cs.status='participating' and c.active and s.active",
        [club.id, club.leagueId, season],
      );
      if (!valid.rows.length) throw Error('Inactive club');
      const id = fingerprint(item);
      const source = 'enwiki-' + fingerprint(r.source);
      for (const [ref, provider, url, licence] of [
        [source, 'Wikipedia', r.source.url, 'CC BY-SA 4.0'],
        [
          'wikidata',
          'Wikidata',
          'https://www.wikidata.org/wiki/Wikidata:Licensing',
          'CC0-1.0',
        ],
      ] as const) {
        await tx.query(
          "insert into sources values ($1,$2,$3,$4,$5,'Wikimedia contributors','verified',true,false) on conflict do nothing",
          [ref, provider, url, r.source.at, licence],
        );
        if (
          !(
            await tx.query(
              "select 1 from sources where id=$1 and url=$2 and verification='verified' and storage_allowed and licence=$3",
              [ref, url, licence],
            )
          ).rows.length
        )
          throw Error('Source unavailable');
      }
      const prior = await tx.query<{ id: string; observed_on: string }>(
        'select b.id,b.observed_on::text from pilot_heads h join pilot_batches b on b.id=h.batch_id where h.club_id=$1',
        [club.id],
      );
      if (prior.rows[0] && prior.rows[0].observed_on > r.checked)
        throw Error('Stale evidence');
      for (const p of r.players) {
        if (
          p.clubId !== club.id ||
          p.season !== season ||
          p.leagueId !== club.leagueId
        )
          throw Error('Mismatched registration');
        const local = p.id.startsWith('local-');
        if (!p.external && !local) {
          if (p.ready || p.member) throw Error('Missing identity');
          continue;
        }
        if (
          local
            ? !p.born || p.external || !/^local-[a-f0-9-]{36}$/.test(p.id)
            : !/^Q[1-9]\d*$/.test(p.external ?? '')
        )
          throw Error('Unrecognized identifier');
        const map = await tx.query<{ player_id: string; born: string | null }>(
          local
            ? 'select id player_id,born::text from players where id=$1'
            : "select player_id,born::text from external_ids join players on players.id=player_id where external_ids.source_id='wikidata' and kind='player' and external_id=$1",
          [local ? p.id : p.external],
        );
        const known = map.rows[0];
        if (known?.born && p.born && known.born !== p.born)
          throw Error('Conflicting canonical birth date');
        p.id = known?.player_id ?? (local ? p.id : randomUUID());
        if (!known) {
          await tx.query(
            'insert into players(id,full_name,display_name,short_name,nationalities,born,source_id) values($1,$2,$3,$4,$5,$6,$7)',
            [
              p.id,
              p.full ?? p.name,
              p.name,
              p.short,
              p.nations,
              p.born,
              source,
            ],
          );
          if (!local)
            await tx.query(
              "insert into external_ids(source_id,kind,external_id,player_id) values ('wikidata','player',$1,$2)",
              [p.external, p.id],
            );
        }
      }
      await tx.query(
        'insert into pilot_batches(id,club_id,season_id,source_id,observed_on,evidence,report) values($1,$2,$3,$4,$5,$6,$7) on conflict do nothing',
        [
          id,
          club.id,
          season,
          source,
          r.checked,
          JSON.stringify(item.evidence),
          JSON.stringify(r),
        ],
      );
      for (const p of r.players)
        if (p.external || p.id.startsWith('local-'))
          await tx.query(
            'insert into pilot_observations values($1,$2,$3,$4,$5,$6,$7,$8::text[]::position_code[],$9) on conflict do nothing',
            [
              id,
              p.id,
              p.number,
              p.loan,
              p.parent,
              p.member,
              p.primary,
              p.secondary,
              p.ready,
            ],
          );
      await tx.query(
        'insert into pilot_heads values($1,$2) on conflict(club_id) do update set batch_id=excluded.batch_id',
        [club.id, id],
      );
      result.push(r);
    }
    const conflicts = await tx.query(
      'select player_id from pilot_heads join pilot_observations using(batch_id) where current_listing group by player_id having count(*)>1',
    );
    if (conflicts.rows.length) throw Error('Conflicting club assignments');
    return result;
  });
}
