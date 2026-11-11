ALTER TABLE "dwell"."room_viewing_appointments"
  ADD COLUMN "care_outcome" VARCHAR(20) NOT NULL DEFAULT 'unknown',
  ADD COLUMN "care_assignee" VARCHAR(100) NOT NULL DEFAULT '',
  ADD COLUMN "care_done" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "care_updated_at" TIMESTAMPTZ(3);

CREATE INDEX "room_viewing_appointments_created_at_id_idx"
  ON "dwell"."room_viewing_appointments"("created_at" DESC, "id" DESC);

CREATE TABLE "dwell"."appointment_care_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "appointment_id" UUID NOT NULL,
  "actor_id" UUID,
  "author" VARCHAR(100) NOT NULL,
  "body" VARCHAR(2000) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "appointment_care_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "appointment_care_events_appointment_id_created_at_id_idx"
  ON "dwell"."appointment_care_events"("appointment_id", "created_at" DESC, "id" DESC);

ALTER TABLE "dwell"."appointment_care_events"
  ADD CONSTRAINT "appointment_care_events_appointment_id_fkey"
  FOREIGN KEY ("appointment_id") REFERENCES "dwell"."room_viewing_appointments"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
