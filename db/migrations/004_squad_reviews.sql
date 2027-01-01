BEGIN;
-- Development staging only. No publication path.
CREATE TABLE IF NOT EXISTS squad_reviews (
 id identifier PRIMARY KEY,
 season_id identifier NOT NULL REFERENCES seasons,
 created_at timestamptz NOT NULL DEFAULT now(),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='array'),
 publication_allowed boolean NOT NULL DEFAULT false CHECK(NOT publication_allowed)
);
CREATE TABLE IF NOT EXISTS squad_head (
 season_id identifier PRIMARY KEY REFERENCES seasons,
 review_id identifier NOT NULL REFERENCES squad_reviews
);
CREATE TABLE IF NOT EXISTS squad_keys (
 provider identifier NOT NULL,
 external_id identifier NOT NULL,
 player_id identifier NOT NULL REFERENCES players,
 PRIMARY KEY(provider,external_id), UNIQUE(provider,player_id)
);
COMMIT;

CREATE OR REPLACE FUNCTION refuse_squad_edit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Squad checkpoints are immutable';
END;
$$;
CREATE OR REPLACE TRIGGER immutable_squad_review BEFORE UPDATE OR DELETE ON squad_reviews
FOR EACH ROW EXECUTE FUNCTION refuse_squad_edit();
