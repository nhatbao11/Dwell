CREATE TABLE "dwell"."conversations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "listing_id" UUID NOT NULL,
  "room_id" UUID NOT NULL, "tenant_id" UUID NOT NULL, "landlord_id" UUID NOT NULL,
  "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', "last_message_at" TIMESTAMPTZ(3),
  "tenant_last_read_at" TIMESTAMPTZ(3), "landlord_last_read_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "conversations_listing_id_tenant_id_key" ON "dwell"."conversations"("listing_id", "tenant_id");
CREATE INDEX "conversations_tenant_id_last_message_at_id_idx" ON "dwell"."conversations"("tenant_id", "last_message_at" DESC, "id" DESC);
CREATE INDEX "conversations_landlord_id_last_message_at_id_idx" ON "dwell"."conversations"("landlord_id", "last_message_at" DESC, "id" DESC);

CREATE TABLE "dwell"."conversation_messages" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "conversation_id" UUID NOT NULL,
  "sender_id" UUID NOT NULL, "client_message_id" UUID, "type" VARCHAR(30) NOT NULL DEFAULT 'TEXT',
  "content" VARCHAR(2000) NOT NULL, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "conversation_messages_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "conversation_messages_sender_id_client_message_id_key" ON "dwell"."conversation_messages"("sender_id", "client_message_id");
CREATE INDEX "conversation_messages_conversation_id_created_at_id_idx" ON "dwell"."conversation_messages"("conversation_id", "created_at" DESC, "id" DESC);

CREATE TABLE "dwell"."room_viewing_appointments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "conversation_id" UUID NOT NULL,
  "listing_id" UUID NOT NULL, "room_id" UUID NOT NULL, "tenant_id" UUID NOT NULL,
  "landlord_id" UUID NOT NULL, "proposed_by_id" UUID NOT NULL,
  "scheduled_at" TIMESTAMPTZ(3) NOT NULL, "note" VARCHAR(1000),
  "status" VARCHAR(30) NOT NULL DEFAULT 'PENDING', "version" INTEGER NOT NULL DEFAULT 1,
  "confirmed_at" TIMESTAMPTZ(3), "cancelled_at" TIMESTAMPTZ(3), "completed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "room_viewing_appointments_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "room_viewing_appointments_tenant_id_scheduled_at_id_idx" ON "dwell"."room_viewing_appointments"("tenant_id", "scheduled_at", "id");
CREATE INDEX "room_viewing_appointments_landlord_id_scheduled_at_id_idx" ON "dwell"."room_viewing_appointments"("landlord_id", "scheduled_at", "id");
CREATE INDEX "room_viewing_appointments_conversation_id_created_at_idx" ON "dwell"."room_viewing_appointments"("conversation_id", "created_at" DESC);

ALTER TABLE "dwell"."conversations" ADD CONSTRAINT "conversations_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."conversations" ADD CONSTRAINT "conversations_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "dwell"."rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."conversations" ADD CONSTRAINT "conversations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."conversations" ADD CONSTRAINT "conversations_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."conversation_messages" ADD CONSTRAINT "conversation_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "dwell"."conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dwell"."conversation_messages" ADD CONSTRAINT "conversation_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "dwell"."conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "dwell"."listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "dwell"."rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dwell"."room_viewing_appointments" ADD CONSTRAINT "room_viewing_appointments_proposed_by_id_fkey" FOREIGN KEY ("proposed_by_id") REFERENCES "dwell"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
