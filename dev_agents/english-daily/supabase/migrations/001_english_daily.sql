BEGIN;
CREATE SCHEMA IF NOT EXISTS english_daily;
REVOKE ALL ON SCHEMA english_daily FROM PUBLIC;
GRANT USAGE ON SCHEMA english_daily TO authenticated;

CREATE TABLE IF NOT EXISTS english_daily.writing (
  id text NOT NULL, date text NOT NULL, topic_id text NOT NULL, title text NOT NULL,
  hash text NOT NULL, content text NOT NULL, answers text NOT NULL, hints_used text NOT NULL,
  words integer NOT NULL, embedding text, review text, rubric_version text, session_id text,
  created_at text NOT NULL, article_id text, article_version integer,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,id)
);
CREATE TABLE IF NOT EXISTS english_daily.runs (
  request_id text NOT NULL, entry_id text NOT NULL, session_id text,
  status text NOT NULL, created_at text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,request_id)
);
CREATE TABLE IF NOT EXISTS english_daily.reading_articles (
  id text NOT NULL, version integer NOT NULL, category text NOT NULL,
  hash text NOT NULL, payload text NOT NULL, embedding text, embedding_model text,
  created_at text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,id,version)
);
CREATE TABLE IF NOT EXISTS english_daily.feed_state (
  id text NOT NULL, etag text, modified text, checked_at text, success_at text, error text,
  item_count integer DEFAULT 0,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,id)
);
CREATE TABLE IF NOT EXISTS english_daily.article_candidates (
  id text NOT NULL, url text NOT NULL, title text NOT NULL, summary text NOT NULL,
  source_id text NOT NULL, publisher text NOT NULL, category text NOT NULL, tags text NOT NULL,
  published_at text, first_seen text NOT NULL, last_seen text NOT NULL,
  body_text text, body_hash text, body_checked_at text, body_status text,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,id), UNIQUE (user_id,url)
);
CREATE TABLE IF NOT EXISTS english_daily.reader_preferences (
  id integer NOT NULL CHECK (id=1), payload text NOT NULL, updated_at text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,id)
);
CREATE TABLE IF NOT EXISTS english_daily.article_feedback (
  candidate_id text NOT NULL, interest integer NOT NULL DEFAULT 0,
  hard integer NOT NULL DEFAULT 0, saved integer NOT NULL DEFAULT 0,
  read_at text, updated_at text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,candidate_id)
);
CREATE TABLE IF NOT EXISTS english_daily.writing_revisions (
  entry_id text NOT NULL, content text NOT NULL, updated_at text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,entry_id)
);
CREATE TABLE IF NOT EXISTS english_daily.notebook_entries (
  id text NOT NULL, payload text NOT NULL, revision integer NOT NULL DEFAULT 1,
  updated_at text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,id)
);
CREATE TABLE IF NOT EXISTS english_daily.ai_usage (
  day text NOT NULL, kind text NOT NULL CHECK (kind IN ('review','reading')), used integer NOT NULL DEFAULT 0,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,day,kind)
);

DO $$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['writing','runs','reading_articles','feed_state','article_candidates','reader_preferences','article_feedback','writing_revisions','notebook_entries','ai_usage'] LOOP
    EXECUTE format('ALTER TABLE english_daily.%I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE english_daily.%I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('DROP POLICY IF EXISTS own_records ON english_daily.%I',relation);
    EXECUTE format('CREATE POLICY own_records ON english_daily.%I TO authenticated USING ((SELECT auth.uid())=user_id) WITH CHECK ((SELECT auth.uid())=user_id)',relation);
    EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON english_daily.%I TO authenticated',relation);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION english_daily.protect_original()
RETURNS trigger LANGUAGE plpgsql SET search_path = english_daily,pg_temp AS $$
BEGIN
  IF (OLD.user_id,OLD.id,OLD.date,OLD.topic_id,OLD.hash,OLD.content,OLD.answers,OLD.hints_used,OLD.article_id,OLD.article_version)
     IS DISTINCT FROM
     (NEW.user_id,NEW.id,NEW.date,NEW.topic_id,NEW.hash,NEW.content,NEW.answers,NEW.hints_used,NEW.article_id,NEW.article_version) THEN
    RAISE EXCEPTION 'original_conflict';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_original ON english_daily.writing;
CREATE TRIGGER protect_original BEFORE UPDATE ON english_daily.writing FOR EACH ROW EXECUTE FUNCTION english_daily.protect_original();
CREATE INDEX IF NOT EXISTS writing_user_date ON english_daily.writing(user_id,date DESC);
CREATE INDEX IF NOT EXISTS runs_user_entry ON english_daily.runs(user_id,entry_id,created_at DESC);
COMMIT;
