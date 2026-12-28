// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { it, expect } from 'vitest';
import { migrate, importClubs } from '@/server/data/importClubs';
it('reconciles two imports and rolls back a late failure', async () => {
  const db = new PGlite();
  try {
    await migrate(db);
    await importClubs(db);
    await db.exec("UPDATE clubs SET display_name='old' WHERE id='c001'");
    await migrate(db);
    expect(await importClubs(db)).toMatchObject({
      clubs: 96,
      promoted: 14,
      relegated: 14,
    });
    expect(
      (
        await db.query(
          `SELECT (select count(*)::int from clubs) clubs,(select count(*)::int from leagues) leagues,(select count(*)::int from club_snapshots) snapshots,(select count(*)::int from club_seasons) memberships,(select count(*)::int from club_seasons join clubs on club_id=id where season_id='2026-27' and active) active,(select count(*)::int from club_seasons where promoted) promoted,(select count(*)::int from sources) sources`,
        )
      ).rows[0],
    ).toEqual({
      clubs: 110,
      leagues: 5,
      snapshots: 1,
      memberships: 192,
      active: 96,
      promoted: 14,
      sources: 10,
    });
    const get = async () =>
      (await db.query("select display_name from clubs where id='c001'")).rows;
    expect(await get()).toEqual([{ display_name: 'Bournemouth' }]);
    await db.exec(
      "update clubs set display_name='preserve' where id='c001'; update sources set publication_allowed=false where url like '%2026-27/fr.1.json'",
    );
    await expect(importClubs(db)).rejects.toThrow(/rights/);
    expect(await get()).toEqual([{ display_name: 'preserve' }]);
    expect(
      (
        await db.query(
          "select jsonb_array_length(manifest->'clubs') n from club_snapshots",
        )
      ).rows,
    ).toEqual([{ n: 96 }]);
  } finally {
    await db.close();
  }
}, 30000);
