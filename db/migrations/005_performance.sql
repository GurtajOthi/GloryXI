-- Private pilot store. The roster revision is an external immutable checkpoint.
CREATE TABLE IF NOT EXISTS performance_snapshot (
 digest text PRIMARY KEY, roster text NOT NULL, version text NOT NULL,
 imported_at timestamptz NOT NULL DEFAULT now(), metadata jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS performance_season (
 snapshot text REFERENCES performance_snapshot, player text, season text, league text,
 aggregate jsonb NOT NULL, PRIMARY KEY(snapshot,player,season,league)
);
CREATE TABLE IF NOT EXISTS performance_match (
 snapshot text, player text, season text, league text, fixture text, club text NOT NULL,
 provider_player text NOT NULL, line jsonb NOT NULL,
 PRIMARY KEY(snapshot,fixture,player), UNIQUE(snapshot,fixture,provider_player),
 FOREIGN KEY(snapshot,player,season,league) REFERENCES performance_season
);
CREATE OR REPLACE FUNCTION preserve_performance() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Immutable performance history'; END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['performance_snapshot','performance_season','performance_match'] LOOP
 IF NOT EXISTS (SELECT FROM pg_trigger WHERE tgname='freeze_'||t AND tgrelid=t::regclass) THEN
 EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION preserve_performance()', 'freeze_'||t,t);
 END IF;
 END LOOP;
END $$;
