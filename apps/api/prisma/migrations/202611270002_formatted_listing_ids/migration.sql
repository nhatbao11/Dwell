-- Convert Listing.id and all listing_id foreign keys from UUID to sequential formatted IDs:
-- LST001, LST002, LST003...

-- 1. Drop foreign keys referencing dwell.listings(id)
ALTER TABLE "dwell"."saved_listings" DROP CONSTRAINT IF EXISTS "saved_listings_listing_id_fkey";
ALTER TABLE "dwell"."listing_publications" DROP CONSTRAINT IF EXISTS "listing_publications_revision_id_listing_id_fkey";
ALTER TABLE "dwell"."listing_publications" DROP CONSTRAINT IF EXISTS "listing_publications_listing_id_fkey";
ALTER TABLE "dwell"."listing_revisions" DROP CONSTRAINT IF EXISTS "listing_revisions_listing_id_fkey";
ALTER TABLE "dwell"."conversations" DROP CONSTRAINT IF EXISTS "conversations_listing_id_fkey";
ALTER TABLE "dwell"."room_viewing_appointments" DROP CONSTRAINT IF EXISTS "room_viewing_appointments_listing_id_fkey";

-- 2. Drop custom covering indexes on listing_revisions and listing_publications before altering column types
DROP INDEX IF EXISTS "dwell"."listing_revisions_latest_status_idx";
DROP INDEX IF EXISTS "dwell"."listing_publications_active_term_idx";

-- 3. Alter dwell.listings.id and all referencing listing_id columns to VARCHAR(40)
ALTER TABLE "dwell"."listings" ALTER COLUMN "id" DROP DEFAULT;
ALTER TABLE "dwell"."listings" ALTER COLUMN "id" TYPE VARCHAR(40) USING "id"::text;

ALTER TABLE "dwell"."saved_listings" ALTER COLUMN "listing_id" TYPE VARCHAR(40) USING "listing_id"::text;
ALTER TABLE "dwell"."listing_revisions" ALTER COLUMN "listing_id" TYPE VARCHAR(40) USING "listing_id"::text;
ALTER TABLE "dwell"."listing_publications" ALTER COLUMN "listing_id" TYPE VARCHAR(40) USING "listing_id"::text;
ALTER TABLE "dwell"."conversations" ALTER COLUMN "listing_id" TYPE VARCHAR(40) USING "listing_id"::text;
ALTER TABLE "dwell"."room_viewing_appointments" ALTER COLUMN "listing_id" TYPE VARCHAR(40) USING "listing_id"::text;

-- 4. Recreate custom covering indexes
CREATE INDEX IF NOT EXISTS "listing_revisions_latest_status_idx"
  ON "dwell"."listing_revisions"("listing_id" DESC, "revision" DESC)
  INCLUDE ("id", "status", "submitted_at");

CREATE INDEX IF NOT EXISTS "listing_publications_active_term_idx"
  ON "dwell"."listing_publications"("expires_at", "starts_at" DESC)
  INCLUDE ("listing_id", "revision_id")
  WHERE "status" = 'ACTIVE';

-- 5. Recreate foreign keys with ON UPDATE CASCADE
ALTER TABLE "dwell"."saved_listings"
  ADD CONSTRAINT "saved_listings_listing_id_fkey"
  FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "dwell"."listing_revisions"
  ADD CONSTRAINT "listing_revisions_listing_id_fkey"
  FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "dwell"."listing_publications"
  ADD CONSTRAINT "listing_publications_listing_id_fkey"
  FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "dwell"."listing_publications"
  ADD CONSTRAINT "listing_publications_revision_id_listing_id_fkey"
  FOREIGN KEY ("revision_id", "listing_id") REFERENCES "dwell"."listing_revisions"("id", "listing_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "dwell"."conversations"
  ADD CONSTRAINT "conversations_listing_id_fkey"
  FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "dwell"."room_viewing_appointments"
  ADD CONSTRAINT "room_viewing_appointments_listing_id_fkey"
  FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- 6. Create sequence and helper function for sequential listing IDs (LST001, LST002, ...)
CREATE SEQUENCE IF NOT EXISTS "dwell"."listing_id_lst_seq" START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION "dwell"."next_formatted_listing_id"()
RETURNS VARCHAR(40) AS $$
DECLARE
  v_num BIGINT;
BEGIN
  v_num := nextval('dwell.listing_id_lst_seq');
  RETURN 'LST' || lpad(v_num::text, 3, '0');
END;
$$ LANGUAGE plpgsql;

-- 7. Migrate any existing listings in dwell.listings to LST001, LST002, ...
DO $$
DECLARE
  rec RECORD;
  v_new_id VARCHAR(40);
  v_max_lst BIGINT;
BEGIN
  SELECT COALESCE(MAX(SUBSTRING(id FROM 4)::BIGINT), 0) INTO v_max_lst
  FROM "dwell"."listings"
  WHERE id ~ '^LST[0-9]+$';

  IF v_max_lst > 0 THEN
    PERFORM setval('dwell.listing_id_lst_seq', v_max_lst, true);
  END IF;

  FOR rec IN
    SELECT l.id AS old_id
    FROM "dwell"."listings" l
    WHERE l.id !~ '^LST[0-9]{3,}$'
    ORDER BY l.created_at ASC, l.id ASC
  LOOP
    v_new_id := "dwell"."next_formatted_listing_id"();
    UPDATE "dwell"."listings" SET "id" = v_new_id WHERE "id" = rec.old_id;
  END LOOP;
END $$;
