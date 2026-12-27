// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, afterAll, it, expect } from 'vitest';
const db = new PGlite();
beforeAll(async () => {
  await db.exec(readFileSync('db/migrations/001_modern.sql', 'utf8'));
  await db.exec(`
INSERT INTO sources VALUES ('test','Synthetic','https://example.invalid',now(),'fixture','','verified',true,true);
INSERT INTO leagues VALUES ('a','Test A','A','AA',1,true,'test'),('b','Test B','B','BB',1,true,'test');
INSERT INTO seasons VALUES ('y','Y','2026-08-01','2027-06-30',true),('old','X','2025-08-01','2026-06-30',false);
INSERT INTO clubs(id,official_name,short_name,abbreviation,country,active,source_id)
VALUES ('one','One','One','ONE','A',true,'test'),('two','Two','Two','TWO','B',true,'test'),('out','Outside','Out','OUT','C',true,'test');
INSERT INTO club_seasons VALUES ('out','old','a','participating','test'),('one','y','a','participating','test'),('two','y','b','participating','test');
INSERT INTO players(id,full_name,display_name,source_id) VALUES ('p','Test Person','Person','test');
INSERT INTO external_ids(source_id,kind,external_id,player_id) VALUES ('test','player','77','p');
INSERT INTO registrations VALUES ('first','p','one','y','2026-08-10',null,true,false,5,'test');
INSERT INTO player_versions VALUES ('v1','p','first','y',null,true,'{"name":"Person"}');
INSERT INTO player_positions VALUES ('v1','CM',true,'test','verified');
INSERT INTO snapshots(id,season_id,as_of,source_id,source_version,validation) VALUES ('mon','y','2027-01-04','test','1','verified');
INSERT INTO snapshot_members VALUES ('mon','p','y','v1');
UPDATE snapshots SET published_at=now() WHERE id='mon';
`);
}, 30000);
afterAll(() => db.close());
it.each([
  "INSERT INTO external_ids(source_id,kind,external_id,player_id) VALUES ('test','player','77','p')",
  "INSERT INTO player_versions VALUES ('bad','p','missing','y',null,true,'{}')",
  "INSERT INTO snapshots(id,season_id,as_of,source_id,source_version,validation,published_at) VALUES ('empty','y','2027-01-05','test','1','verified',now())",
  "INSERT INTO players(id,full_name,display_name,source_id) VALUES ('p','Duplicate','Copy','test')",
  "INSERT INTO registrations VALUES ('x','p','two','y','2027-01-01',null,true,true,5,'test')",
  "INSERT INTO registrations VALUES ('x','p','two','y','2026-08-11','2026-08-12',false,true,5,'test')",
  "UPDATE registrations SET club_id='two' WHERE id='first'",
  "DELETE FROM snapshot_members WHERE snapshot_id='mon'",
  "UPDATE player_versions SET eligible=false WHERE id='v1'",
  "INSERT INTO player_positions VALUES ('v1','CB',false,'test','verified')",
  "UPDATE snapshots SET validation='pending' WHERE id='mon'",
  "INSERT INTO club_seasons VALUES ('missing','y','b','participating','test')",
  "INSERT INTO club_seasons VALUES ('one','missing','b','participating','test')",
  "INSERT INTO player_statistics(player_id,club_id,season_id,competition_id,appearances,starts,updated_at,source_id) VALUES ('p','one','y','a',2,3,now(),'test')",
])('rejects %s', async (sql) => {
  await expect(db.exec(sql)).rejects.toThrow();
});
it('keeps Monday intact across a Tuesday loan, return and departure outside the pool', async () => {
  await db.exec(`
UPDATE registrations SET ends='2027-01-05', active=false WHERE id='first';
INSERT INTO registrations VALUES ('loan','p','two','y','2027-01-05',null,true,true,8,'test');
INSERT INTO player_versions VALUES ('v2','p','loan','y','r2',true,'{"name":"Person"}');
INSERT INTO snapshots(id,season_id,as_of,source_id,source_version,validation) VALUES ('tue','y','2027-01-05','test','2','verified');
INSERT INTO snapshot_members VALUES ('tue','p','y','v2');`);
  const publish = "UPDATE snapshots SET published_at=now() WHERE id='tue'";
  await expect(db.exec(publish)).rejects.toThrow(/not publishable/);
  await db.exec(
    "INSERT INTO player_positions VALUES ('v2','CAM',true,'test','verified');UPDATE sources SET publication_allowed=false",
  );
  await expect(db.exec(publish)).rejects.toThrow(/not publishable/);
  await db.exec('UPDATE sources SET publication_allowed=true;' + publish);
  await db.exec(`
UPDATE registrations SET ends='2027-01-20',active=false WHERE id='loan';
INSERT INTO registrations VALUES ('back','p','one','y','2027-01-20','2027-01-30',false,false,5,'test'),('away','p','out','y','2027-01-30',null,true,false,null,'test');
INSERT INTO player_versions VALUES ('v3','p','away','y',null,true,'{}');
INSERT INTO snapshots(id,season_id,as_of,source_id,source_version,validation) VALUES ('later','y','2027-02-01','test','3','verified');
INSERT INTO player_positions VALUES ('v3','CM',true,'test','verified');
INSERT INTO snapshot_members VALUES ('later','p','y','v3');`);
  await expect(
    db.exec("UPDATE snapshots SET published_at=now() WHERE id='later'"),
  ).rejects.toThrow(/not publishable/);
  expect(
    (
      await db.query(
        'SELECT snapshot_id,version_id FROM snapshot_members JOIN snapshots ON id=snapshot_id WHERE published_at IS NOT NULL ORDER BY as_of',
      )
    ).rows,
  ).toEqual([
    { snapshot_id: 'mon', version_id: 'v1' },
    { snapshot_id: 'tue', version_id: 'v2' },
  ]);
});
