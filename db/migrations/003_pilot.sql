BEGIN;
-- A squad listing is evidence, not a dated federation registration.
CREATE TABLE pilot_batches (
 id identifier PRIMARY KEY, club_id identifier NOT NULL, season_id identifier NOT NULL,
 source_id identifier NOT NULL REFERENCES sources, observed_on date NOT NULL,
 evidence jsonb NOT NULL, report jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(club_id,season_id) REFERENCES club_seasons,
 UNIQUE(id,club_id), CHECK(report->>'publication' = 'blocked')
);
CREATE TABLE pilot_observations (
 batch_id identifier REFERENCES pilot_batches, player_id identifier REFERENCES players,
 shirt smallint CHECK(shirt BETWEEN 1 AND 999), loan boolean, parent_club text,
 current_listing boolean NOT NULL, primary_role position_code, secondary_roles position_code[] NOT NULL,
 reviewed boolean NOT NULL, PRIMARY KEY(batch_id,player_id),
 CHECK(NOT reviewed OR (current_listing AND primary_role IS NOT NULL))
);
CREATE TABLE pilot_heads (
 club_id identifier PRIMARY KEY, batch_id identifier NOT NULL,
 FOREIGN KEY(batch_id,club_id) REFERENCES pilot_batches(id,club_id)
);
COMMIT;
