import type { PGlite } from '@electric-sql/pglite';
import { id, type RecordData } from './client.mts';
// A link is explicitly selected by a reviewer, never a fuzzy name match.
export async function linkReviewed(
  db: PGlite,
  links: RecordData[],
  at: string,
) {
  return db.transaction(async (tx) => {
    await tx.query(
      `insert into sources values ('pitchapi','PitchAPI','https://api.pitchapi.dev/v1',$1,'https://pitchapi.dev/terms','Local pilot only','pending',true,false) on conflict do nothing`,
      [at],
    );
    if (
      !(
        await tx.query(
          "select 1 from sources where id='pitchapi' and storage_allowed and not publication_allowed",
        )
      ).rows.length
    )
      throw Error('Check source permissions');
    for (const r of links) {
      const external = id(r.external, 'p');
      const valid = await tx.query(
        'select 1 from pilot_heads join pilot_observations using(batch_id) where club_id=$1 and player_id=$2 and current_listing and shirt=$3',
        [r.club, r.player, r.shirt],
      );
      if (!valid.rows.length) throw Error('Check pilot identity');
      const previous = await tx.query<RecordData>(
        "select player_id,external_id from external_ids where kind='player' and source_id='pitchapi' and (external_id=$1 or player_id=$2)",
        [external, r.player],
      );
      if (
        previous.rows.some(
          (a) => a.player_id !== r.player || a.external_id !== external,
        )
      )
        throw Error('Conflicting mapping');
      await tx.query(
        "insert into external_ids(source_id,kind,external_id,player_id) values ('pitchapi','player',$1,$2) on conflict do nothing",
        [external, r.player],
      );
    }
  });
}
