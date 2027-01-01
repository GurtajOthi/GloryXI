# Modern storage

Run `pnpm test tests/integration/database.test.ts` with frozen dependencies. The test applies [001](../db/migrations/001_modern.sql) to a disposable local PostgreSQL engine (PGlite) with synthetic fixtures. No server, key or browser bundle dependency. For a blank private PostgreSQL database run `psql -v ON_ERROR_STOP=1 -f db/migrations/001_modern.sql` once. No hosted migration was run.

PostgreSQL supports cross-table constraints, temporal checks and atomic publication. Use numbered forward migrations, back up before upgrades, test a shadow restore and compare snapshot manifests before switching readers. Keep one serialized import writer and restrict all other roles to approved projections. Rehearse locking and concurrent access on server PostgreSQL before deployment. Supabase is an optional host with the same SQL, subject to private schema permissions and API exposure review. Generated files alone make transfer validation difficult. Use them only as licensed read caches.

## Identity and time

- Internal opaque IDs survive name changes. Map each external key by stable source namespace and kind. Keep provider retrieval metadata and record exact release information in the snapshot source version.
- Leagues and clubs persist. One domestic membership per club and season captures promotion or withdrawal without rewriting prior years. Season end is inclusive.
- A player has multiple possible nationalities and zero or more playing registrations. Close the old spell before opening another in one transaction. Dates use [start, end) with open ends bounded by season for overlap checks. Suspend parent registration during loans. Open a fresh spell on return. Outside clubs may have registrations without eligible membership. Hold uncertain dates for review.
- Versions reference a registration for club and player. Positions attach to a version. Store timestamped statistics by player, club, domestic competition and season, keeping transfers split. Optional advanced metrics require reviewed definitions and units.

## Replays

Reuse unchanged versions via snapshot_members. Freeze approved names, club labels, display attributes and any rating inputs needed for replay in display_data or immutable references. Issue a new version for each changed payload, rating revision, role or spell. Never hydrate old games from mutable profiles or latest statistics.

Stage privately, validate, mark verified, then set published_at in a single transaction. Publication checks membership and rights and freezes the snapshot, links, roles and versions. Resolve the latest approved published snapshot for the active season (published_at descending, ID tie-breaker) once per new game. Pin its ID, version IDs, rules build, seed and decisions for saves, replays and friends. Bind a daily challenge once at its UTC boundary. A Tuesday move or weekly rating revision leaves Monday intact. Correct errors by publishing a successor. Block serving revoked data even for old games. Historical eligibility would need a separate publication policy using the same registrations.

## Club release

[Club import](CLUB_DATABASE.md) uses migration 002. league_seasons records capacity by year, club_seasons records promotion and participation and club_snapshots holds the frozen identity manifest. This separate release requires no players. The local data uses July through June as accounting boundaries, independent of individual fixture dates. Previous membership uses the same permanent key. The importer never overwrites a published manifest. Production write privileges and concurrent database deployment remain future work.

## Local squad observations

[Migration 003](../db/migrations/003_pilot.sql) adds local candidate batches, observations and active review pointers. See [pilot recovery](PLAYER_PILOT.md) for transactional updates. These records do not supply registration dates or authorize gameplay.

## Modern review storage

[Migration 004](../db/migrations/004_squad_reviews.sql) adds provider mappings, immutable private JSONB observations and a transactional season pointer to a separate local copy. It reuses canonical players and existing club membership. No speculative registration dates. A SHA-256 digest of sorted-key content identifies each review within that identity store. Preserve the database for UUID continuity. Historical review data stays pinned on rollback, including past club observations. Snapshot copies trade disk space for straightforward recovery. Read [commands and evidence](SQUADS.md).

## Performance evidence

[Migration 005](../db/migrations/005_performance.sql) applies in the isolated private performance PGlite store. A content digest pins source timestamps, reviewed roster, normalized lines and calculation revision. Composite foreign keys bind lines to player-competition seasons. One line per person and provider identity per fixture. Preserve local text IDs and match-time club. Transactional inserts, duplicate constraints and update/delete triggers protect prior revisions. SQL commits precede atomic file export. See [recovery](PERFORMANCE.md).

## Domestic season · 4D.2

[Season replay](SEASON_PERFORMANCE.md) uses a separate PGlite store, migration 005 plus idempotent 006 indexes and bounded inserts in one transaction. Match evidence retains provider, club, player, competition, date, role and flags. Join the immutable roster pin for membership. Digest inputs include batch hashes, rows, version, cutoff and competition summaries. The development route reads individual projections only.

## 4D.3 · [Historical domestic evidence](HISTORICAL_PERFORMANCE.md)

A second PGlite store keeps previous history independently recoverable. Migration 007 indexes player and competition dates. Migration 008 keeps unmatched observations by provider and match without a canonical player key. The linked and held partitions are inserted together and must be disjoint. Use the immutable pair of digests to join histories by permanent player ID.

## Section 4E

The private [normalization workspace](NORMALIZATION.md) adds a content-addressed derived file index beside existing database revisions. Only an atomic pointer changes. Keep the pinned PostgreSQL-compatible identities and migrations unchanged. No client database download.
