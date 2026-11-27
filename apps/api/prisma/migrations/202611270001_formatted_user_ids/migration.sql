-- Drop user foreign keys temporarily so user ID columns can be widened from UUID to VARCHAR(40)
ALTER TABLE "dwell"."user_roles" DROP CONSTRAINT IF EXISTS "user_roles_user_id_fkey";
ALTER TABLE "dwell"."auth_sessions" DROP CONSTRAINT IF EXISTS "auth_sessions_user_id_fkey";
ALTER TABLE "dwell"."user_audits" DROP CONSTRAINT IF EXISTS "user_audits_actor_user_id_fkey";
ALTER TABLE "dwell"."user_audits" DROP CONSTRAINT IF EXISTS "user_audits_target_user_id_fkey";
ALTER TABLE "dwell"."password_resets" DROP CONSTRAINT IF EXISTS "password_resets_user_id_fkey";
ALTER TABLE "dwell"."listings" DROP CONSTRAINT IF EXISTS "listings_owner_id_fkey";
ALTER TABLE "dwell"."listing_usages" DROP CONSTRAINT IF EXISTS "listing_usages_user_id_fkey";
ALTER TABLE "dwell"."listing_grants" DROP CONSTRAINT IF EXISTS "listing_grants_user_id_fkey";
ALTER TABLE "dwell"."media_assets" DROP CONSTRAINT IF EXISTS "media_assets_owner_id_fkey";
ALTER TABLE "dwell"."properties" DROP CONSTRAINT IF EXISTS "properties_landlord_id_fkey";
ALTER TABLE "dwell"."saved_listings" DROP CONSTRAINT IF EXISTS "saved_listings_tenant_id_fkey";
ALTER TABLE "dwell"."conversations" DROP CONSTRAINT IF EXISTS "conversations_tenant_id_fkey";
ALTER TABLE "dwell"."conversations" DROP CONSTRAINT IF EXISTS "conversations_landlord_id_fkey";
ALTER TABLE "dwell"."conversation_messages" DROP CONSTRAINT IF EXISTS "conversation_messages_sender_id_fkey";
ALTER TABLE "dwell"."room_viewing_appointments" DROP CONSTRAINT IF EXISTS "room_viewing_appointments_tenant_id_fkey";
ALTER TABLE "dwell"."room_viewing_appointments" DROP CONSTRAINT IF EXISTS "room_viewing_appointments_landlord_id_fkey";
ALTER TABLE "dwell"."room_viewing_appointments" DROP CONSTRAINT IF EXISTS "room_viewing_appointments_proposed_by_id_fkey";
ALTER TABLE "dwell"."feedbacks" DROP CONSTRAINT IF EXISTS "feedbacks_user_id_fkey";
ALTER TABLE "dwell"."service_subscriptions" DROP CONSTRAINT IF EXISTS "service_subscriptions_user_id_fkey";

-- Widen user primary key and all referencing columns to VARCHAR(40)
ALTER TABLE "dwell"."users" ALTER COLUMN "id" TYPE VARCHAR(40) USING "id"::text;
ALTER TABLE "dwell"."user_roles" ALTER COLUMN "user_id" TYPE VARCHAR(40) USING "user_id"::text;
ALTER TABLE "dwell"."auth_sessions" ALTER COLUMN "user_id" TYPE VARCHAR(40) USING "user_id"::text;
ALTER TABLE "dwell"."user_audits" ALTER COLUMN "actor_user_id" TYPE VARCHAR(40) USING "actor_user_id"::text;
ALTER TABLE "dwell"."user_audits" ALTER COLUMN "target_user_id" TYPE VARCHAR(40) USING "target_user_id"::text;
ALTER TABLE "dwell"."password_resets" ALTER COLUMN "user_id" TYPE VARCHAR(40) USING "user_id"::text;
ALTER TABLE "dwell"."listings" ALTER COLUMN "owner_id" TYPE VARCHAR(40) USING "owner_id"::text;
ALTER TABLE "dwell"."listing_revisions" ALTER COLUMN "decided_by" TYPE VARCHAR(40) USING "decided_by"::text;
ALTER TABLE "dwell"."listing_grants" ALTER COLUMN "user_id" TYPE VARCHAR(40) USING "user_id"::text;
ALTER TABLE "dwell"."listing_usages" ALTER COLUMN "user_id" TYPE VARCHAR(40) USING "user_id"::text;
ALTER TABLE "dwell"."media_assets" ALTER COLUMN "owner_id" TYPE VARCHAR(40) USING "owner_id"::text;
ALTER TABLE "dwell"."properties" ALTER COLUMN "landlord_id" TYPE VARCHAR(40) USING "landlord_id"::text;
ALTER TABLE "dwell"."saved_listings" ALTER COLUMN "tenant_id" TYPE VARCHAR(40) USING "tenant_id"::text;
ALTER TABLE "dwell"."conversations" ALTER COLUMN "tenant_id" TYPE VARCHAR(40) USING "tenant_id"::text;
ALTER TABLE "dwell"."conversations" ALTER COLUMN "landlord_id" TYPE VARCHAR(40) USING "landlord_id"::text;
ALTER TABLE "dwell"."conversation_messages" ALTER COLUMN "sender_id" TYPE VARCHAR(40) USING "sender_id"::text;
ALTER TABLE "dwell"."room_viewing_appointments" ALTER COLUMN "tenant_id" TYPE VARCHAR(40) USING "tenant_id"::text;
ALTER TABLE "dwell"."room_viewing_appointments" ALTER COLUMN "landlord_id" TYPE VARCHAR(40) USING "landlord_id"::text;
ALTER TABLE "dwell"."room_viewing_appointments" ALTER COLUMN "proposed_by_id" TYPE VARCHAR(40) USING "proposed_by_id"::text;
ALTER TABLE "dwell"."appointment_care_events" ALTER COLUMN "actor_id" TYPE VARCHAR(40) USING "actor_id"::text;
ALTER TABLE "dwell"."feedbacks" ALTER COLUMN "user_id" TYPE VARCHAR(40) USING "user_id"::text;
ALTER TABLE "dwell"."feedback_events" ALTER COLUMN "user_id" TYPE VARCHAR(40) USING "user_id"::text;
ALTER TABLE "dwell"."service_package_events" ALTER COLUMN "actor_id" TYPE VARCHAR(40) USING "actor_id"::text;
ALTER TABLE "dwell"."service_subscriptions" ALTER COLUMN "user_id" TYPE VARCHAR(40) USING "user_id"::text;

-- Restore foreign keys with ON UPDATE CASCADE so ID renumbering propagates cleanly
ALTER TABLE "dwell"."user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dwell"."auth_sessions" ADD CONSTRAINT "auth_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dwell"."user_audits" ADD CONSTRAINT "user_audits_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."user_audits" ADD CONSTRAINT "user_audits_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."password_resets" ADD CONSTRAINT "password_resets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dwell"."listings" ADD CONSTRAINT "listings_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."listing_grants" ADD CONSTRAINT "listing_grants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."listing_usages" ADD CONSTRAINT "listing_usages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."listing_grants"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."media_assets" ADD CONSTRAINT "media_assets_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."properties" ADD CONSTRAINT "properties_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."saved_listings" ADD CONSTRAINT "saved_listings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dwell"."conversations" ADD CONSTRAINT "conversations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."conversations" ADD CONSTRAINT "conversations_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."conversation_messages" ADD CONSTRAINT "conversation_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_proposed_by_id_fkey" FOREIGN KEY ("proposed_by_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."feedbacks" ADD CONSTRAINT "feedbacks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dwell"."service_subscriptions" ADD CONSTRAINT "service_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enforce single role per account: if any existing account has both TENANT and LANDLORD, keep LANDLORD
DELETE FROM "dwell"."user_roles" r
WHERE r."role_code" = 'TENANT'
  AND EXISTS (
    SELECT 1 FROM "dwell"."user_roles" l
    WHERE l."user_id" = r."user_id" AND l."role_code" = 'LANDLORD'
  );

-- Update role validation trigger to accept VARCHAR(40) user IDs and enforce at most one role per account
CREATE OR REPLACE FUNCTION dwell.check_user_role_combination() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE target VARCHAR(40); assigned TEXT[]; disabled TIMESTAMPTZ;
BEGIN
  IF TG_TABLE_NAME = 'users' THEN target := NEW.id;
  ELSE
    IF TG_OP = 'UPDATE' AND NEW.user_id <> OLD.user_id THEN
      IF NOT EXISTS (SELECT 1 FROM dwell.users WHERE id = NEW.user_id) OR EXISTS (SELECT 1 FROM dwell.users WHERE id = OLD.user_id) THEN
        RAISE EXCEPTION 'Role assignments cannot move between accounts' USING ERRCODE = '23514';
      END IF;
    END IF;
    target := CASE WHEN TG_OP = 'DELETE' THEN OLD.user_id ELSE NEW.user_id END;
  END IF;
  SELECT disabled_at INTO disabled FROM dwell.users WHERE id = target FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT COALESCE(array_agg(role_code::text), ARRAY[]::text[]) INTO assigned FROM dwell.user_roles WHERE user_id = target;
  IF cardinality(assigned) = 0 THEN
    IF disabled IS NULL THEN RAISE EXCEPTION 'An active account must have a role' USING ERRCODE = '23514'; END IF;
  ELSIF cardinality(assigned) <> 1 THEN
    RAISE EXCEPTION 'Each account must have exactly one role' USING ERRCODE = '23514';
  ELSIF NOT assigned <@ ARRAY['ADMIN','COLLABORATOR','LANDLORD','TENANT']::text[] THEN
    RAISE EXCEPTION 'Unsupported account role combination' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;

-- Dedicated sequence generator per prefix: LOR001, TEN001, CTV001, EMP001
CREATE SEQUENCE IF NOT EXISTS "dwell"."user_id_lor_seq" START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS "dwell"."user_id_ten_seq" START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS "dwell"."user_id_ctv_seq" START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS "dwell"."user_id_emp_seq" START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION dwell.next_formatted_user_id(role_code TEXT) RETURNS VARCHAR(40) LANGUAGE plpgsql AS $$
DECLARE
  prefix TEXT;
  seq_name TEXT;
  next_val BIGINT;
BEGIN
  CASE role_code
    WHEN 'LANDLORD' THEN prefix := 'LOR'; seq_name := 'dwell.user_id_lor_seq';
    WHEN 'TENANT' THEN prefix := 'TEN'; seq_name := 'dwell.user_id_ten_seq';
    WHEN 'COLLABORATOR' THEN prefix := 'CTV'; seq_name := 'dwell.user_id_ctv_seq';
    WHEN 'ADMIN' THEN prefix := 'EMP'; seq_name := 'dwell.user_id_emp_seq';
    ELSE prefix := 'TEN'; seq_name := 'dwell.user_id_ten_seq';
  END CASE;
  EXECUTE format('SELECT nextval(%L)', seq_name) INTO next_val;
  RETURN prefix || lpad(next_val::text, 3, '0');
END $$;

-- Convert any existing non-formatted user IDs into sequential LOR001 / TEN001 / CTV001 / EMP001
DO $$
DECLARE
  rec RECORD;
  new_id VARCHAR(40);
BEGIN
  FOR rec IN
    SELECT u.id AS old_id,
      COALESCE(
        (SELECT r.role_code FROM dwell.user_roles r WHERE r.user_id = u.id ORDER BY CASE r.role_code WHEN 'ADMIN' THEN 1 WHEN 'COLLABORATOR' THEN 2 WHEN 'LANDLORD' THEN 3 ELSE 4 END LIMIT 1),
        'TENANT'
      ) AS role_code
    FROM dwell.users u
    WHERE u.id !~ '^(LOR|TEN|CTV|EMP)[0-9]{3,}$'
    ORDER BY u.created_at ASC, u.id ASC
  LOOP
    new_id := dwell.next_formatted_user_id(rec.role_code);
    WHILE EXISTS (SELECT 1 FROM dwell.users WHERE id = new_id) LOOP
      new_id := dwell.next_formatted_user_id(rec.role_code);
    END LOOP;

    UPDATE dwell.users SET id = new_id WHERE id = rec.old_id;
    UPDATE dwell.listing_revisions SET decided_by = new_id WHERE decided_by = rec.old_id;
    UPDATE dwell.appointment_care_events SET actor_id = new_id WHERE actor_id = rec.old_id;
    UPDATE dwell.feedback_events SET user_id = new_id WHERE user_id = rec.old_id;
    UPDATE dwell.service_package_events SET actor_id = new_id WHERE actor_id = rec.old_id;
    UPDATE dwell.finance_sessions SET user_id = new_id WHERE user_id = rec.old_id;
    UPDATE dwell.user_search_logs SET user_id = new_id WHERE user_id = rec.old_id;
  END LOOP;
END $$;
