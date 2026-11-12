CREATE TABLE IF NOT EXISTS "dwell"."service_packages" (
  "id" VARCHAR(40) NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "reference" VARCHAR(40) NOT NULL DEFAULT '',
  "audience" VARCHAR(20) NOT NULL DEFAULT 'landlord',
  "group" VARCHAR(60) NOT NULL DEFAULT '',
  "description" VARCHAR(200) NOT NULL DEFAULT '',
  "free" BOOLEAN NOT NULL DEFAULT false,
  "price" INTEGER NOT NULL DEFAULT 0,
  "duration" INTEGER NOT NULL DEFAULT 30,
  "starts_on" VARCHAR(20) NOT NULL DEFAULT '',
  "ends_on" VARCHAR(20) NOT NULL DEFAULT '',
  "benefits" JSONB NOT NULL DEFAULT '[]',
  "once" BOOLEAN NOT NULL DEFAULT false,
  "conditions" VARCHAR(1000) NOT NULL DEFAULT '',
  "display_name" VARCHAR(100) NOT NULL DEFAULT '',
  "badge" VARCHAR(40) NOT NULL DEFAULT '',
  "details" VARCHAR(2000) NOT NULL DEFAULT '',
  "highlights" JSONB NOT NULL DEFAULT '[]',
  "display_order" INTEGER NOT NULL DEFAULT 0,
  "status" VARCHAR(20) NOT NULL DEFAULT 'draft',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "service_packages_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "service_packages_status_display_order_updated_at_idx" ON "dwell"."service_packages"("status", "display_order" ASC, "updated_at" DESC);

CREATE TABLE IF NOT EXISTS "dwell"."service_package_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "package_id" VARCHAR(40) NOT NULL,
  "actor_id" UUID,
  "author" VARCHAR(100) NOT NULL,
  "kind" VARCHAR(20) NOT NULL DEFAULT 'status',
  "body" VARCHAR(500) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "service_package_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "service_package_events_package_id_created_at_id_idx" ON "dwell"."service_package_events"("package_id", "created_at" DESC, "id" DESC);

CREATE TABLE IF NOT EXISTS "dwell"."service_subscriptions" (
  "id" VARCHAR(40) NOT NULL,
  "user_id" UUID NOT NULL,
  "package_id" VARCHAR(40) NOT NULL,
  "package_name" VARCHAR(100) NOT NULL,
  "price" INTEGER NOT NULL DEFAULT 0,
  "starts_at" TIMESTAMPTZ(3),
  "ends_at" TIMESTAMPTZ(3),
  "status" VARCHAR(20) NOT NULL DEFAULT 'active',
  "benefits" JSONB NOT NULL DEFAULT '[]',
  "remaining" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "service_subscriptions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "service_subscriptions_user_id_created_at_idx" ON "dwell"."service_subscriptions"("user_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "service_subscriptions_package_id_status_idx" ON "dwell"."service_subscriptions"("package_id", "status");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'service_package_events_package_id_fkey'
  ) THEN
    ALTER TABLE "dwell"."service_package_events"
      ADD CONSTRAINT "service_package_events_package_id_fkey"
      FOREIGN KEY ("package_id") REFERENCES "dwell"."service_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'service_subscriptions_user_id_fkey'
  ) THEN
    ALTER TABLE "dwell"."service_subscriptions"
      ADD CONSTRAINT "service_subscriptions_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'service_subscriptions_package_id_fkey'
  ) THEN
    ALTER TABLE "dwell"."service_subscriptions"
      ADD CONSTRAINT "service_subscriptions_package_id_fkey"
      FOREIGN KEY ("package_id") REFERENCES "dwell"."service_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
