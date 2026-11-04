CREATE TABLE "dwell"."role_audits" (
  "id" UUID NOT NULL,
  "actor_user_id" UUID,
  "target_user_id" UUID NOT NULL,
  "role_code" VARCHAR(40) NOT NULL,
  "action" VARCHAR(30) NOT NULL CHECK ("action" IN ('GRANT', 'REVOKE', 'BOOTSTRAP_ADMIN')),
  "reason" VARCHAR(500) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "role_audits_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "role_audits_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "role_audits_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "role_audits_target_user_id_created_at_idx" ON "dwell"."role_audits"("target_user_id", "created_at");
ALTER TABLE "dwell"."role_audits" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "dwell"."role_audits" FROM PUBLIC;
-- Supabase has these roles; vanilla PostgreSQL (including CI) may not.
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "dwell"."role_audits" FROM anon;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "dwell"."role_audits" FROM authenticated;
  END IF;
END $$;
