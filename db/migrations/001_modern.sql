BEGIN;
CREATE DOMAIN identifier AS text CHECK (length(btrim(VALUE)) > 0);
CREATE DOMAIN tally AS integer CHECK (VALUE >= 0);
CREATE TYPE position_code AS ENUM ('GK','RB','LB','RWB','LWB','CB','CDM','CM','CAM','RM','LM','RW','LW','CF','ST');
CREATE TYPE review_state AS ENUM ('pending','verified','rejected');
CREATE TABLE sources (
 id identifier PRIMARY KEY, provider identifier NOT NULL, url identifier NOT NULL CHECK (url ~ '^https://[^/]+'),
 retrieved_at timestamptz NOT NULL, licence identifier NOT NULL, attribution text NOT NULL,
 verification review_state NOT NULL DEFAULT 'pending', storage_allowed boolean NOT NULL DEFAULT false,
 publication_allowed boolean NOT NULL DEFAULT false
);
CREATE TABLE leagues (
 id identifier PRIMARY KEY, display_name identifier NOT NULL, country identifier NOT NULL,
 country_code identifier NOT NULL, tier integer NOT NULL CHECK(tier>0), active boolean NOT NULL,
 source_id identifier NOT NULL REFERENCES sources
);
CREATE TABLE seasons (
 id identifier PRIMARY KEY, display_name identifier NOT NULL, starts date NOT NULL, ends date NOT NULL,
 active boolean NOT NULL, CHECK(starts<ends)
);
CREATE TABLE clubs (
 id identifier PRIMARY KEY, official_name identifier NOT NULL, short_name identifier NOT NULL,
 abbreviation identifier NOT NULL, country identifier NOT NULL, primary_colour text, secondary_colour text,
 authorized_crest text, active boolean NOT NULL, source_id identifier NOT NULL REFERENCES sources
);
CREATE TABLE club_seasons (
 club_id identifier REFERENCES clubs, season_id identifier REFERENCES seasons,
 league_id identifier NOT NULL REFERENCES leagues, status text NOT NULL CHECK(status IN ('participating','withdrawn','pending')),
 source_id identifier NOT NULL REFERENCES sources,
 PRIMARY KEY(club_id,season_id), UNIQUE(club_id,season_id,league_id)
);
CREATE TABLE players (
 id identifier PRIMARY KEY, full_name identifier NOT NULL, display_name identifier NOT NULL,
 short_name identifier, nationalities text[] NOT NULL DEFAULT '{}', born date CHECK(born<=CURRENT_DATE),
 foot text CHECK(foot IN ('left','right','both')), authorized_portrait text,
 source_id identifier NOT NULL REFERENCES sources
);
CREATE TABLE external_ids (
 source_id identifier REFERENCES sources, kind text CHECK(kind IN ('league','club','player','season')),
 external_id identifier, player_id identifier REFERENCES players, club_id identifier REFERENCES clubs,
 league_id identifier REFERENCES leagues, season_id identifier REFERENCES seasons,
 PRIMARY KEY(source_id,kind,external_id),
 CHECK(num_nonnulls(player_id,club_id,league_id,season_id)=1 AND
 CASE kind WHEN 'player' THEN player_id WHEN 'club' THEN club_id WHEN 'league' THEN league_id ELSE season_id END IS NOT NULL)
);
-- Effective playing registrations only. A loan suspends the parent spell.
CREATE TABLE registrations (
 id identifier PRIMARY KEY, player_id identifier NOT NULL REFERENCES players, club_id identifier NOT NULL REFERENCES clubs,
 season_id identifier NOT NULL REFERENCES seasons, starts date NOT NULL, ends date,
 active boolean NOT NULL, loan boolean NOT NULL, shirt smallint CHECK(shirt BETWEEN 1 AND 999),
 source_id identifier NOT NULL REFERENCES sources,
 CHECK(ends IS NULL OR starts<ends), UNIQUE(id,player_id,season_id),
 UNIQUE(player_id,season_id,starts)
);
CREATE UNIQUE INDEX one_current_club ON registrations(player_id) WHERE active;
CREATE FUNCTION guard_spell() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM 1 FROM players WHERE id=NEW.player_id FOR UPDATE;
 IF NOT EXISTS (SELECT FROM seasons WHERE id=NEW.season_id AND NEW.starts BETWEEN starts AND ends
   AND (NEW.ends IS NULL OR NEW.ends<=ends+1)) THEN RAISE EXCEPTION 'outside season'; END IF;
 IF EXISTS (SELECT FROM registrations r JOIN seasons s ON s.id=r.season_id
   WHERE r.player_id=NEW.player_id AND r.id<>NEW.id AND
   daterange(r.starts,coalesce(r.ends,s.ends+1)) && daterange(NEW.starts,coalesce(NEW.ends,(SELECT ends+1 FROM seasons WHERE id=NEW.season_id)))
   ) THEN RAISE EXCEPTION 'overlapping spells'; END IF;
 IF TG_OP='UPDATE' AND (OLD.id,OLD.player_id,OLD.club_id,OLD.season_id,OLD.starts)
   IS DISTINCT FROM (NEW.id,NEW.player_id,NEW.club_id,NEW.season_id,NEW.starts)
   THEN RAISE EXCEPTION 'create a new registration'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER spell_guard BEFORE INSERT OR UPDATE ON registrations FOR EACH ROW EXECUTE FUNCTION guard_spell();

CREATE TABLE snapshots (
 id identifier PRIMARY KEY, season_id identifier NOT NULL REFERENCES seasons, as_of date NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), source_id identifier NOT NULL REFERENCES sources,
 source_version identifier NOT NULL, validation review_state NOT NULL DEFAULT 'pending',
 published_at timestamptz, UNIQUE(id,season_id)
);
CREATE TABLE player_versions (
 id identifier PRIMARY KEY, player_id identifier NOT NULL REFERENCES players, registration_id identifier NOT NULL,
 season_id identifier NOT NULL, rating_version identifier, eligible boolean NOT NULL,
 display_data jsonb NOT NULL CHECK(jsonb_typeof(display_data)='object'),
 FOREIGN KEY(registration_id,player_id,season_id) REFERENCES registrations(id,player_id,season_id),
 UNIQUE(id,player_id,season_id)
);
CREATE TABLE player_positions (
 version_id identifier REFERENCES player_versions, role position_code, is_primary boolean NOT NULL,
 source_id identifier NOT NULL REFERENCES sources, verification review_state NOT NULL DEFAULT 'pending',
 PRIMARY KEY(version_id,role)
);
CREATE UNIQUE INDEX one_primary ON player_positions(version_id) WHERE is_primary;
CREATE TABLE player_statistics (
 player_id identifier REFERENCES players, club_id identifier, season_id identifier, competition_id identifier,
 appearances tally, starts tally, minutes tally, goals tally, assists tally, tackles tally, interceptions tally,
 saves tally, goals_conceded tally, clean_sheets tally, advanced jsonb,
 updated_at timestamptz NOT NULL, source_id identifier NOT NULL REFERENCES sources,
 PRIMARY KEY(player_id,club_id,season_id,competition_id,updated_at),
 FOREIGN KEY(club_id,season_id,competition_id) REFERENCES club_seasons(club_id,season_id,league_id),
 CHECK(starts<=appearances AND clean_sheets<=appearances AND (appearances<>0 OR coalesce(minutes,0)=0))
);
CREATE TABLE snapshot_members (
 snapshot_id identifier, player_id identifier, season_id identifier NOT NULL, version_id identifier NOT NULL,
 PRIMARY KEY(snapshot_id,player_id),
 FOREIGN KEY(snapshot_id,season_id) REFERENCES snapshots(id,season_id),
 FOREIGN KEY(version_id,player_id,season_id) REFERENCES player_versions(id,player_id,season_id)
);
CREATE FUNCTION protect_members() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT FROM snapshots WHERE id IN (OLD.snapshot_id,NEW.snapshot_id) AND published_at IS NOT NULL)
 THEN RAISE EXCEPTION 'published snapshot'; END IF;
 RETURN coalesce(NEW,OLD);
END $$;
CREATE TRIGGER freeze_members BEFORE INSERT OR UPDATE OR DELETE ON snapshot_members FOR EACH ROW EXECUTE FUNCTION protect_members();
CREATE FUNCTION protect_versions() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT FROM snapshot_members m JOIN snapshots s ON s.id=m.snapshot_id
 WHERE s.published_at IS NOT NULL AND m.version_id IN
 (coalesce(to_jsonb(NEW)->>'version_id',to_jsonb(NEW)->>'id'),coalesce(to_jsonb(OLD)->>'version_id',to_jsonb(OLD)->>'id')))
 THEN RAISE EXCEPTION 'published version'; END IF;
 RETURN coalesce(NEW,OLD);
END $$;
CREATE TRIGGER freeze_roles BEFORE INSERT OR UPDATE OR DELETE ON player_positions FOR EACH ROW EXECUTE FUNCTION protect_versions();
CREATE TRIGGER freeze_versions BEFORE UPDATE OR DELETE ON player_versions FOR EACH ROW EXECUTE FUNCTION protect_versions();
CREATE FUNCTION check_publication() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP<>'INSERT' AND OLD.published_at IS NOT NULL THEN RAISE EXCEPTION 'published snapshot'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF NEW.published_at IS NULL THEN RETURN NEW; END IF;
 IF NEW.validation<>'verified' OR NOT EXISTS(SELECT FROM seasons WHERE id=NEW.season_id AND active AND NEW.as_of BETWEEN starts AND ends)
 OR NOT EXISTS(SELECT FROM snapshot_members WHERE snapshot_id=NEW.id)
 OR EXISTS(
 SELECT FROM snapshot_members m JOIN player_versions v ON v.id=m.version_id JOIN registrations r ON r.id=v.registration_id
 JOIN players p ON p.id=v.player_id JOIN clubs c ON c.id=r.club_id
 LEFT JOIN club_seasons cs ON cs.club_id=r.club_id AND cs.season_id=r.season_id
 LEFT JOIN leagues l ON l.id=cs.league_id
 WHERE m.snapshot_id=NEW.id AND (
 NOT v.eligible OR NOT r.active OR NOT c.active OR l.active IS NOT TRUE OR cs.status IS DISTINCT FROM 'participating'
 OR NOT (NEW.as_of <@ daterange(r.starts,r.ends))
 OR NOT EXISTS(SELECT FROM player_positions WHERE version_id=v.id AND is_primary)
 OR EXISTS(SELECT FROM player_positions pp JOIN sources src ON src.id=pp.source_id WHERE version_id=v.id
 AND (pp.verification<>'verified' OR NOT src.publication_allowed OR NOT src.storage_allowed OR src.verification<>'verified'))
 OR EXISTS(SELECT FROM sources WHERE id IN (NEW.source_id,p.source_id,r.source_id,c.source_id,cs.source_id,l.source_id)
 AND (NOT publication_allowed OR NOT storage_allowed OR verification<>'verified'))
 )) THEN RAISE EXCEPTION 'snapshot not publishable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER publication BEFORE INSERT OR UPDATE OR DELETE ON snapshots FOR EACH ROW EXECUTE FUNCTION check_publication();
COMMIT;
