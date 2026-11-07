WITH ranked AS (
  SELECT "id", ROW_NUMBER() OVER (
    PARTITION BY "conversation_id"
    ORDER BY "updated_at" DESC, "id" DESC
  ) AS position
  FROM "dwell"."room_viewing_appointments"
  WHERE "status" IN ('PENDING', 'RESCHEDULE_PROPOSED', 'CONFIRMED')
)
UPDATE "dwell"."room_viewing_appointments" AS appointment
SET "status" = 'CANCELLED',
    "cancelled_at" = CURRENT_TIMESTAMP,
    "version" = appointment."version" + 1,
    "updated_at" = CURRENT_TIMESTAMP
FROM ranked
WHERE appointment."id" = ranked."id" AND ranked.position > 1;

CREATE UNIQUE INDEX "room_viewing_appointments_one_active_per_conversation"
ON "dwell"."room_viewing_appointments"("conversation_id")
WHERE "status" IN ('PENDING', 'RESCHEDULE_PROPOSED', 'CONFIRMED');
