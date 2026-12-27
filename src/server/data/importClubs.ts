import { readFile } from 'node:fs/promises';
import type { PGlite } from '@electric-sql/pglite';
import { catalogue, relegated, validate } from '../../data/clubs/catalogue.ts';
import {
  competitions,
  previous,
  season,
  revision,
  verifiedAt,
  fixtureUrl,
} from '../../data/clubs/leagues.ts';

export const snapshot = 'clubs-2026-27-v1';
export async function migrate(db: PGlite) {
  for (const [table, file] of [
    ['sources', '001_modern'],
    ['club_snapshots', '002_clubs'],
  ] as const) {
    const result = await db.query<{ existing: string | null }>(
      'select to_regclass($1) as existing',
      [table],
    );
    if (!result.rows[0]?.existing)
      await db.exec(await readFile('db/migrations/' + file + '.sql', 'utf8'));
  }
}

export async function importClubs(db: PGlite) {
  validate();
  return db.transaction(async (tx) => {
    for (const year of [previous, season]) {
      const start = Number(year.slice(0, 4));
      await tx.query(
        'INSERT INTO seasons VALUES ($1,$2,$3,$4,$5) ON CONFLICT(id) DO UPDATE SET active=excluded.active',
        [
          year,
          year.replace('-', '/'),
          start + '-07-01',
          start + 1 + '-06-30',
          year === season,
        ],
      );
      for (const l of competitions) {
        const source = 'openfootball-' + revision + '-' + year + '-' + l.file;
        await tx.query(
          `INSERT INTO sources VALUES ($1,'OpenFootball',$2,$3,'CC0-1.0','OpenFootball','verified',true,true) ON CONFLICT DO NOTHING`,
          [source, fixtureUrl(l, year), '2026-12-27T17:16:49Z'],
        );
        const approved = await tx.query(
          "SELECT id FROM sources WHERE id=$1 AND url=$2 AND verification='verified' AND storage_allowed AND publication_allowed",
          [source, fixtureUrl(l, year)],
        );
        if (!approved.rows.length) throw Error('Check source rights ' + source);
        await tx.query(
          `INSERT INTO leagues(id,display_name,country,country_code,tier,active,source_id,official_name,code,accent,evidence,verified_at) VALUES ($1,$2,$3,$4,1,true,$5,$6,$7,$8,$9,$10)
 ON CONFLICT(id) DO UPDATE SET display_name=excluded.display_name,official_name=excluded.official_name,active=true,code=excluded.code,accent=excluded.accent,source_id=excluded.source_id,evidence=excluded.evidence,verified_at=excluded.verified_at`,
          [
            l.id,
            l.name,
            l.country,
            l.countryCode,
            source,
            l.official,
            l.code,
            l.accent,
            l.evidence,
            verifiedAt,
          ],
        );
        await tx.query(
          'INSERT INTO league_seasons VALUES ($1,$2,$3,$4) ON CONFLICT(league_id,season_id) DO UPDATE SET expected_count=excluded.expected_count,source_id=excluded.source_id',
          [l.id, year, l.count, source],
        );
        const pool =
          year === season
            ? catalogue
            : [...catalogue.filter((c) => !c.promoted), ...relegated];
        for (const c of pool.filter((c) => c.leagueId === l.id)) {
          const current = catalogue.find((record) => record.id === c.id);
          await tx.query(
            `INSERT INTO clubs(id,official_name,short_name,abbreviation,country,primary_colour,secondary_colour,active,source_id,display_name,country_code,aliases,pattern,accent,reference_url,provider_name)
 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
 ON CONFLICT(id) DO UPDATE SET official_name=excluded.official_name,short_name=excluded.short_name,abbreviation=excluded.abbreviation,country=excluded.country,primary_colour=excluded.primary_colour,secondary_colour=excluded.secondary_colour,active=excluded.active,source_id=excluded.source_id,display_name=excluded.display_name,country_code=excluded.country_code,aliases=excluded.aliases,pattern=excluded.pattern,accent=excluded.accent,reference_url=excluded.reference_url,provider_name=excluded.provider_name`,
            [
              c.id,
              current?.fullName ?? c.sourceName,
              current?.shortName ?? c.sourceName,
              c.code,
              current?.country ?? l.country,
              current?.primary ?? null,
              current?.secondary ?? null,
              c.active,
              source,
              current?.name ?? c.sourceName,
              current?.countryCode ?? l.countryCode,
              current?.aliases ?? [],
              current?.pattern ?? null,
              current?.accent ?? null,
              current?.reference ?? null,
              c.sourceName,
            ],
          );
          await tx.query(
            `INSERT INTO club_seasons VALUES ($1,$2,$3,'participating',$4,$5,$6)
 ON CONFLICT(club_id,season_id) DO UPDATE SET league_id=excluded.league_id,status='participating',source_id=excluded.source_id,promoted=excluded.promoted,verified_at=excluded.verified_at`,
            [
              c.id,
              year,
              l.id,
              source,
              year === season && current ? current.promoted : null,
              verifiedAt,
            ],
          );
        }
      }
      const counts = await tx.query<{ league_id: string; total: number }>(
        "SELECT league_id,count(*)::int total FROM club_seasons WHERE season_id=$1 AND status='participating' GROUP BY league_id",
        [year],
      );
      if (
        counts.rows.length !== 5 ||
        competitions.some(
          (l) =>
            !counts.rows.some(
              (r) => r.league_id === l.id && r.total === l.count,
            ),
        )
      )
        throw Error('Unexpected membership ' + year);
    }
    const data = JSON.stringify({ competitions, clubs: catalogue });
    await tx.query(
      'INSERT INTO club_snapshots(id,season_id,source_revision,manifest) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      [snapshot, season, revision, data],
    );
    const match = await tx.query(
      'SELECT id FROM club_snapshots WHERE id=$1 AND manifest=$2::jsonb AND source_revision=$3 AND season_id=$4',
      [snapshot, data, revision, season],
    );
    if (!match.rows.length)
      throw Error('Snapshot changed. Review and increment version.');
    return {
      snapshot,
      clubs: catalogue.length,
      promoted: catalogue.filter((c) => c.promoted).length,
      relegated: relegated.length,
      leagues: competitions.map((l) => [l.code, l.count]),
    };
  });
}
