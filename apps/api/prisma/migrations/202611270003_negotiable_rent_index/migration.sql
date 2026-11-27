-- Match the public price-filter expression: textual prices must remain NULL
-- rather than fail every revision INSERT/UPDATE through the expression index.
BEGIN;

DROP INDEX dwell.listing_revision_rent_idx;
CREATE INDEX listing_revision_rent_idx
  ON dwell.listing_revisions ((
    CASE WHEN draft->>'rent' ~ '^[0-9]+$'
      THEN (draft->>'rent')::numeric
      ELSE NULL
    END
  ));

ANALYZE dwell.listing_revisions;
COMMIT;
