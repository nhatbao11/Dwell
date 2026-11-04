ALTER TABLE dwell.role_audits RENAME TO user_audits;
ALTER TABLE dwell.user_audits RENAME CONSTRAINT role_audits_pkey TO user_audits_pkey;
ALTER TABLE dwell.user_audits RENAME CONSTRAINT role_audits_actor_user_id_fkey TO user_audits_actor_user_id_fkey;
ALTER TABLE dwell.user_audits RENAME CONSTRAINT role_audits_target_user_id_fkey TO user_audits_target_user_id_fkey;
ALTER INDEX dwell.role_audits_target_user_id_created_at_idx RENAME TO user_audits_target_user_id_created_at_idx;
ALTER TABLE dwell.user_audits ALTER COLUMN role_code DROP NOT NULL;
ALTER TABLE dwell.user_audits ADD COLUMN details JSONB;
ALTER TABLE dwell.user_audits DROP CONSTRAINT role_audits_action_check;
ALTER TABLE dwell.user_audits ADD CONSTRAINT user_audits_action_check CHECK (action IN ('GRANT','REVOKE','BOOTSTRAP_ADMIN','LOCK','UNLOCK','REVOKE_SESSIONS'));

-- Existing staff accounts retain their identity and highest internal role.
-- Record every removed role and revoke sessions so clients reload the new policy.
WITH removed AS (
  DELETE FROM dwell.user_roles r
  WHERE EXISTS (SELECT 1 FROM dwell.user_roles s WHERE s.user_id = r.user_id AND s.role_code IN ('ADMIN','COLLABORATOR'))
    AND (r.role_code IN ('TENANT','LANDLORD') OR (r.role_code = 'COLLABORATOR' AND EXISTS (SELECT 1 FROM dwell.user_roles a WHERE a.user_id = r.user_id AND a.role_code = 'ADMIN')))
  RETURNING user_id, role_code
), logged AS (
  INSERT INTO dwell.user_audits (id, target_user_id, role_code, action, reason)
  SELECT gen_random_uuid(), user_id, role_code, 'REVOKE', 'Chuẩn hóa tài khoản nội bộ: tách vai trò thuê/cho thuê và chỉ giữ một vai trò nội bộ.' FROM removed
  RETURNING target_user_id
)
UPDATE dwell.auth_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE revoked_at IS NULL AND user_id IN (SELECT target_user_id FROM logged);

-- Deferred checks validate the final transaction state, including role replacement.
CREATE FUNCTION dwell.check_user_role_combination() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE target UUID; assigned TEXT[]; disabled TIMESTAMPTZ;
BEGIN
  IF TG_TABLE_NAME = 'users' THEN target := NEW.id;
  ELSE
    IF TG_OP = 'UPDATE' AND NEW.user_id <> OLD.user_id THEN RAISE EXCEPTION 'Role assignments cannot move between accounts' USING ERRCODE = '23514'; END IF;
    target := CASE WHEN TG_OP = 'DELETE' THEN OLD.user_id ELSE NEW.user_id END;
  END IF;
  SELECT disabled_at INTO disabled FROM dwell.users WHERE id = target;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT COALESCE(array_agg(role_code::text), ARRAY[]::text[]) INTO assigned FROM dwell.user_roles WHERE user_id = target;
  IF cardinality(assigned) = 0 THEN
    IF disabled IS NULL THEN RAISE EXCEPTION 'An active account must have a role' USING ERRCODE = '23514'; END IF;
  ELSIF assigned && ARRAY['ADMIN','COLLABORATOR']::text[] THEN
    IF cardinality(assigned) <> 1 THEN RAISE EXCEPTION 'Internal accounts must have exactly one internal role' USING ERRCODE = '23514'; END IF;
  ELSIF NOT assigned <@ ARRAY['TENANT','LANDLORD']::text[] THEN
    RAISE EXCEPTION 'Unsupported account role combination' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER user_roles_valid_combination AFTER INSERT OR UPDATE OR DELETE ON dwell.user_roles DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION dwell.check_user_role_combination();
CREATE CONSTRAINT TRIGGER users_valid_role_state AFTER INSERT OR UPDATE ON dwell.users DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION dwell.check_user_role_combination();
