-- Announcements, prayer requests and livestreams belong to a congregation, so a
-- member only sees their own church's items. An empty congregation_id on an
-- announcement means a national notice from the platform administrators.
-- Portable SQL: runs on both H2 (MODE=PostgreSQL, tests) and PostgreSQL (production).

ALTER TABLE announcements ADD COLUMN congregation_id VARCHAR(255) DEFAULT '' NOT NULL;
ALTER TABLE prayer_feed ADD COLUMN congregation_id VARCHAR(255) DEFAULT '' NOT NULL;
ALTER TABLE livestreams ADD COLUMN congregation_id VARCHAR(255) DEFAULT '' NOT NULL;

CREATE INDEX IF NOT EXISTS idx_announcements_congregation ON announcements(congregation_id);
CREATE INDEX IF NOT EXISTS idx_prayer_feed_congregation ON prayer_feed(congregation_id);
CREATE INDEX IF NOT EXISTS idx_livestreams_congregation ON livestreams(congregation_id);
