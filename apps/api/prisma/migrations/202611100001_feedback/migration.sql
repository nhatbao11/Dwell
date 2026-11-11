CREATE TABLE "dwell"."feedbacks" (
  "id" VARCHAR(40) NOT NULL,
  "user_id" UUID NOT NULL,
  "role" VARCHAR(20) NOT NULL,
  "category" VARCHAR(30) NOT NULL,
  "subject" VARCHAR(150) NOT NULL,
  "description" VARCHAR(5000) NOT NULL,
  "expected" VARCHAR(2000) NOT NULL DEFAULT '',
  "status" VARCHAR(30) NOT NULL DEFAULT 'new',
  "priority" VARCHAR(20) NOT NULL DEFAULT 'normal',
  "assignee" VARCHAR(100) NOT NULL DEFAULT '',
  "refs" JSONB NOT NULL DEFAULT '[]',
  "attachments" JSONB NOT NULL DEFAULT '[]',
  "satisfaction" INTEGER,
  "satisfaction_comment" VARCHAR(500),
  "satisfaction_at" TIMESTAMPTZ(3),
  "resolved_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "feedbacks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "feedbacks_user_id_updated_at_id_idx" ON "dwell"."feedbacks"("user_id", "updated_at" DESC, "id" DESC);
CREATE INDEX "feedbacks_status_priority_updated_at_idx" ON "dwell"."feedbacks"("status", "priority", "updated_at" DESC);

CREATE TABLE "dwell"."feedback_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "record_id" VARCHAR(40) NOT NULL,
  "user_id" UUID,
  "author" VARCHAR(100) NOT NULL,
  "kind" VARCHAR(20) NOT NULL,
  "title" VARCHAR(200),
  "body" VARCHAR(2000) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "feedback_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "feedback_events_record_id_created_at_id_idx" ON "dwell"."feedback_events"("record_id", "created_at" ASC, "id" ASC);

ALTER TABLE "dwell"."feedbacks" ADD CONSTRAINT "feedbacks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dwell"."feedback_events" ADD CONSTRAINT "feedback_events_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "dwell"."feedbacks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
