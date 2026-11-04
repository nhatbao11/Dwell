-- Stable account pagination and latest-login lookups. No data/role changes.
CREATE INDEX "users_created_at_id_idx" ON "dwell"."users" ("created_at" DESC, "id" DESC);
CREATE INDEX "auth_sessions_user_id_created_at_idx" ON "dwell"."auth_sessions" ("user_id", "created_at" DESC);
