-- Recordings belong to the church that published them, like livestreams (V059).
-- An empty congregation_id is a national recording that every member can see.
-- language records the service language, for example English, Kikuyu or Swahili.
-- Portable SQL: runs on both H2 (MODE=PostgreSQL, tests) and PostgreSQL (production).

ALTER TABLE sermons ADD COLUMN congregation_id VARCHAR(255) DEFAULT '' NOT NULL;
ALTER TABLE sermons ADD COLUMN language VARCHAR(40) DEFAULT '' NOT NULL;
ALTER TABLE livestreams ADD COLUMN language VARCHAR(40) DEFAULT '' NOT NULL;

CREATE INDEX IF NOT EXISTS idx_sermons_congregation ON sermons(congregation_id);
