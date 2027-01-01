-- Restricted evidence only. There is intentionally no fabricated player key.
CREATE TABLE IF NOT EXISTS historical_observation (
 snapshot text REFERENCES performance_snapshot, fixture text, provider_player text,
 club text NOT NULL, line jsonb NOT NULL CHECK (line->>'id' IS NULL),
 PRIMARY KEY(snapshot,fixture,provider_player)
);
CREATE INDEX IF NOT EXISTS historical_club ON historical_observation(snapshot,club);
CREATE OR REPLACE TRIGGER freeze_historical_observation BEFORE UPDATE OR DELETE
 ON historical_observation FOR EACH ROW EXECUTE FUNCTION preserve_performance();
