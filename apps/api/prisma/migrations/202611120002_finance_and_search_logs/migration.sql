CREATE TABLE IF NOT EXISTS "dwell"."finance_sessions" (
  "sid" VARCHAR(40) NOT NULL,
  "at" TIMESTAMPTZ(3) NOT NULL,
  "user_id" VARCHAR(60) NOT NULL,
  "user_name" VARCHAR(120) NOT NULL DEFAULT '',
  "package_id" VARCHAR(40) NOT NULL,
  "package_name" VARCHAR(100) NOT NULL,
  "package_price" INTEGER NOT NULL DEFAULT 0,
  "package_credits" INTEGER NOT NULL DEFAULT 1,
  "package_term" INTEGER NOT NULL DEFAULT 30,
  "package_group" VARCHAR(60) NOT NULL DEFAULT 'Gói đăng tin',
  "package_status" VARCHAR(30) NOT NULL DEFAULT 'Đang bán',
  "order_id" VARCHAR(40) NOT NULL DEFAULT '',
  "stopped_at" INTEGER NOT NULL DEFAULT 5,
  "pay_status" VARCHAR(40) NOT NULL DEFAULT '',
  "verified" INTEGER,
  "refund" INTEGER NOT NULL DEFAULT 0,
  "recon" VARCHAR(40) NOT NULL DEFAULT '',
  "activation" VARCHAR(40) NOT NULL DEFAULT '',
  "invoice" VARCHAR(40) NOT NULL DEFAULT '',
  "expired" BOOLEAN NOT NULL DEFAULT false,
  "used" INTEGER NOT NULL DEFAULT 0,
  "expected" INTEGER,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "finance_sessions_pkey" PRIMARY KEY ("sid")
);

CREATE INDEX IF NOT EXISTS "finance_sessions_at_sid_idx"
  ON "dwell"."finance_sessions"("at" DESC, "sid" DESC);

CREATE INDEX IF NOT EXISTS "finance_sessions_user_id_at_idx"
  ON "dwell"."finance_sessions"("user_id", "at" DESC);

CREATE INDEX IF NOT EXISTS "finance_sessions_package_id_pay_status_idx"
  ON "dwell"."finance_sessions"("package_id", "pay_status");

CREATE TABLE IF NOT EXISTS "dwell"."user_search_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" VARCHAR(60),
  "visitor_id" VARCHAR(60) NOT NULL DEFAULT '',
  "user_name" VARCHAR(120) NOT NULL DEFAULT 'Khách vãng lai',
  "user_role" VARCHAR(30) NOT NULL DEFAULT 'GUEST',
  "search_mode" VARCHAR(30) NOT NULL DEFAULT 'filter',
  "keyword" VARCHAR(200) NOT NULL DEFAULT '',
  "province" VARCHAR(100) NOT NULL DEFAULT '',
  "district" VARCHAR(100) NOT NULL DEFAULT '',
  "property_type" VARCHAR(60) NOT NULL DEFAULT '',
  "min_price" INTEGER,
  "max_price" INTEGER,
  "radius_km" DOUBLE PRECISION,
  "amenities" JSONB NOT NULL DEFAULT '[]',
  "results_count" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "user_search_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "user_search_logs_created_at_id_idx"
  ON "dwell"."user_search_logs"("created_at" DESC, "id" DESC);

CREATE INDEX IF NOT EXISTS "user_search_logs_search_mode_created_at_idx"
  ON "dwell"."user_search_logs"("search_mode", "created_at" DESC);

CREATE INDEX IF NOT EXISTS "user_search_logs_user_role_created_at_idx"
  ON "dwell"."user_search_logs"("user_role", "created_at" DESC);

CREATE INDEX IF NOT EXISTS "user_search_logs_province_district_idx"
  ON "dwell"."user_search_logs"("province", "district");
