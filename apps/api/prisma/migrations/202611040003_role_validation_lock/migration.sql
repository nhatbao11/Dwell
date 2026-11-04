-- Serialize cross-row validation even for concurrent direct SQL writes.
CREATE OR REPLACE FUNCTION dwell.check_user_role_combination() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE target UUID; assigned TEXT[]; disabled TIMESTAMPTZ;
BEGIN
  IF TG_TABLE_NAME = 'users' THEN target := NEW.id;
  ELSE
    IF TG_OP = 'UPDATE' AND NEW.user_id <> OLD.user_id THEN RAISE EXCEPTION 'Role assignments cannot move between accounts' USING ERRCODE = '23514'; END IF;
    target := CASE WHEN TG_OP = 'DELETE' THEN OLD.user_id ELSE NEW.user_id END;
  END IF;
  SELECT disabled_at INTO disabled FROM dwell.users WHERE id = target FOR UPDATE;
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
