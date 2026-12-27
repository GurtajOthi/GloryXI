BEGIN;
ALTER TABLE leagues ADD COLUMN official_name identifier, ADD COLUMN code identifier UNIQUE,
 ADD COLUMN accent text, ADD COLUMN evidence text, ADD COLUMN verified_at timestamptz;
CREATE TABLE league_seasons (
 league_id identifier REFERENCES leagues, season_id identifier REFERENCES seasons,
 expected_count integer NOT NULL CHECK(expected_count > 0), source_id identifier NOT NULL REFERENCES sources,
 PRIMARY KEY (league_id,season_id)
);
ALTER TABLE clubs ADD COLUMN display_name identifier, ADD COLUMN country_code identifier,
 ADD COLUMN locality text, ADD COLUMN aliases text[], ADD COLUMN pattern text, ADD COLUMN accent text,
 ADD COLUMN reference_url text, ADD COLUMN provider_name text;
ALTER TABLE club_seasons ADD COLUMN promoted boolean, ADD COLUMN verified_at timestamptz;
CREATE TABLE club_snapshots (
 id identifier PRIMARY KEY, season_id identifier NOT NULL REFERENCES seasons,
 source_revision identifier NOT NULL, published_at timestamptz NOT NULL DEFAULT now(),
 manifest jsonb NOT NULL CHECK(jsonb_typeof(manifest)='object')
);
COMMIT;
