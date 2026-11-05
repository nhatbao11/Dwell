-- Small covering index: find each listing's latest submitted revision without
-- reading full historical JSON snapshots. Review decisions update status in-place.
CREATE INDEX listing_revision_latest_cover_idx
  ON dwell.listing_revisions (listing_id DESC, revision DESC)
  INCLUDE (id, status, submitted_at);

-- Immutable revision prices support range filtering without extracting numeric
-- values from every historical draft. JSON expression indexes stay in SQL.
CREATE INDEX listing_revision_rent_idx
  ON dwell.listing_revisions (((draft->>'rent')::numeric));

-- Collect expression statistics now so the price filter can use the new index
-- on an existing database without waiting for future writes/autovacuum.
ANALYZE dwell.listing_revisions;
