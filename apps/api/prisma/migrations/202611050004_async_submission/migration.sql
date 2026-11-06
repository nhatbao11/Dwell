-- Additive: old synchronous clients and revisions continue to work.
ALTER TABLE dwell.listing_revisions ADD COLUMN submission_hash varchar(64);
ALTER TABLE dwell.listing_revisions ADD COLUMN media_check_at timestamptz(3);
CREATE INDEX listing_revisions_status_media_check_at_idx ON dwell.listing_revisions(status,media_check_at);
