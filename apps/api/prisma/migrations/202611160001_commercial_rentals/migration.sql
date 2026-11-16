-- Commercial premises have no residential occupancy limit.
ALTER TABLE dwell.rooms ALTER COLUMN max_tenants DROP NOT NULL;
