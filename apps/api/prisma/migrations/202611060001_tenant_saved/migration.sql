CREATE TABLE "dwell"."saved_listings" (
    "tenant_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "saved_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_listings_pkey" PRIMARY KEY ("tenant_id", "listing_id"),
    CONSTRAINT "saved_listings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "saved_listings_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "saved_listings_tenant_id_saved_at_listing_id_idx"
ON "dwell"."saved_listings"("tenant_id", "saved_at" DESC, "listing_id");

CREATE TABLE "dwell"."saved_searches" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "search_href" VARCHAR(2048) NOT NULL,
    "filters" JSONB NOT NULL DEFAULT '[]',
    "notifications_enabled" BOOLEAN NOT NULL DEFAULT false,
    "saved_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "saved_searches_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "saved_searches_tenant_id_search_href_key"
ON "dwell"."saved_searches"("tenant_id", "search_href");

CREATE INDEX "saved_searches_tenant_id_saved_at_id_idx"
ON "dwell"."saved_searches"("tenant_id", "saved_at" DESC, "id");
