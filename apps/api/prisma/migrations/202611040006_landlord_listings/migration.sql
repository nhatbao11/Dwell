CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;
-- Prisma may restrict search_path to dwell; PostGIS can already live in public
-- (Docker) or extensions (Supabase). Resolve its actual installation schema.
DO $$ DECLARE extension_schema text;
BEGIN
  SELECT n.nspname INTO STRICT extension_schema FROM pg_extension e
    JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='postgis';
  PERFORM set_config('search_path', format('dwell,%I,public', extension_schema), false);
END $$;
-- CreateTable
CREATE TABLE "dwell"."listings" (
    "room_id" UUID,
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "draft" JSONB NOT NULL,
    "media" JSONB NOT NULL DEFAULT '[]',
    "cover" INTEGER NOT NULL DEFAULT 0,
    "archived_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dwell"."listing_revisions" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "draft" JSONB NOT NULL,
    "media" JSONB NOT NULL,
    "cover" INTEGER NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'pending',
    "checks" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "reason" TEXT,
    "decided_by" UUID,
    "decided_at" TIMESTAMPTZ(3),
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dwell"."listing_publications" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    "starts_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "listing_publications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dwell"."listing_grants" (
    "user_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 3,
    "consumed" INTEGER NOT NULL DEFAULT 0,
    "campaign" TEXT NOT NULL DEFAULT 'landlord-welcome-v1',

    CONSTRAINT "listing_grants_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "dwell"."listing_usages" (
    "publication_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_usages_pkey" PRIMARY KEY ("publication_id")
);

-- CreateTable
CREATE TABLE "dwell"."media_assets" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "staging_key" TEXT NOT NULL,
    "storage_key" TEXT,
    "public_key" TEXT,
    "kind" VARCHAR(10) NOT NULL,
    "mime" VARCHAR(60) NOT NULL,
    "size" INTEGER NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "width" INTEGER,
    "height" INTEGER,
    "seconds" DOUBLE PRECISION,
    "fingerprint" TEXT,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dwell"."properties" (
    "id" UUID NOT NULL,
    "landlord_id" UUID NOT NULL,
    "address" TEXT NOT NULL,
    "ward" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "province" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "location" geometry(Point,4326),

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dwell"."rooms" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "room_number" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    "area_sqm" DECIMAL(10,2) NOT NULL,
    "base_price_monthly" DECIMAL(14,0) NOT NULL,
    "deposit_amount" DECIMAL(14,0),
    "max_tenants" INTEGER NOT NULL,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "listings_room_id_key" ON "dwell"."listings"("room_id");

-- CreateIndex
CREATE INDEX "listings_owner_id_updated_at_id_idx" ON "dwell"."listings"("owner_id", "updated_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "listing_revisions_status_submitted_at_idx" ON "dwell"."listing_revisions"("status", "submitted_at");

-- CreateIndex
CREATE UNIQUE INDEX "listing_revisions_listing_id_revision_key" ON "dwell"."listing_revisions"("listing_id", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "listing_revisions_id_listing_id_key" ON "dwell"."listing_revisions"("id", "listing_id");

-- CreateIndex
CREATE INDEX "listing_publications_status_expires_at_idx" ON "dwell"."listing_publications"("status", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_staging_key_key" ON "dwell"."media_assets"("staging_key");

-- CreateIndex
CREATE INDEX "media_assets_owner_id_created_at_idx" ON "dwell"."media_assets"("owner_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_property_id_room_number_key" ON "dwell"."rooms"("property_id", "room_number");

-- AddForeignKey
ALTER TABLE "dwell"."listings" ADD CONSTRAINT "listings_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "dwell"."rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."listings" ADD CONSTRAINT "listings_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."listing_revisions" ADD CONSTRAINT "listing_revisions_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."listing_publications" ADD CONSTRAINT "listing_publications_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."listing_publications" ADD CONSTRAINT "listing_publications_revision_id_listing_id_fkey" FOREIGN KEY ("revision_id", "listing_id") REFERENCES "dwell"."listing_revisions"("id", "listing_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."listing_grants" ADD CONSTRAINT "listing_grants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."listing_usages" ADD CONSTRAINT "listing_usages_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "dwell"."listing_publications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."listing_usages" ADD CONSTRAINT "listing_usages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."listing_grants"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."media_assets" ADD CONSTRAINT "media_assets_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."properties" ADD CONSTRAINT "properties_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."rooms" ADD CONSTRAINT "rooms_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "dwell"."properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX listing_one_pending ON dwell.listing_revisions(listing_id) WHERE status = 'pending';
CREATE UNIQUE INDEX listing_one_active_publication ON dwell.listing_publications(listing_id) WHERE status IN ('ACTIVE','PAUSED');
ALTER TABLE dwell.listing_grants ADD CONSTRAINT listing_grant_balance CHECK (quantity >= 0 AND consumed >= 0 AND consumed <= quantity);
ALTER TABLE dwell.properties ADD CONSTRAINT property_coordinates CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180);
CREATE INDEX properties_location_idx ON dwell.properties USING gist (location);
CREATE OR REPLACE FUNCTION dwell.sync_property_location() RETURNS trigger LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
BEGIN NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude),4326); RETURN NEW; END $$;
CREATE TRIGGER properties_location_sync BEFORE INSERT OR UPDATE OF latitude,longitude ON dwell.properties FOR EACH ROW EXECUTE FUNCTION dwell.sync_property_location();
ALTER TABLE dwell.listings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dwell.listings FROM PUBLIC;
ALTER TABLE dwell.listing_revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dwell.listing_revisions FROM PUBLIC;
ALTER TABLE dwell.listing_publications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dwell.listing_publications FROM PUBLIC;
ALTER TABLE dwell.listing_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dwell.listing_grants FROM PUBLIC;
ALTER TABLE dwell.listing_usages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dwell.listing_usages FROM PUBLIC;
ALTER TABLE dwell.media_assets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dwell.media_assets FROM PUBLIC;
ALTER TABLE dwell.properties ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dwell.properties FROM PUBLIC;
ALTER TABLE dwell.rooms ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dwell.rooms FROM PUBLIC;

CREATE INDEX listing_revision_location_idx ON dwell.listing_revisions USING gist ((ST_SetSRID(ST_MakePoint(longitude,latitude),4326)::geography));

ALTER TABLE dwell.media_assets ADD COLUMN stored_bytes integer NOT NULL DEFAULT 0, ADD COLUMN staging_deleted_at timestamptz(3);
