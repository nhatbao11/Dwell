-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "dwell";

-- CreateTable
CREATE TABLE "dwell"."users" (
    "id" UUID NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(10) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "email_verified_at" TIMESTAMPTZ(3),
    "phone_verified_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dwell"."roles" (
    "code" VARCHAR(40) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "dwell"."user_roles" (
    "user_id" UUID NOT NULL,
    "role_code" VARCHAR(40) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_code")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "dwell"."users"("email");

-- CreateIndex
CREATE INDEX "user_roles_role_code_idx" ON "dwell"."user_roles"("role_code");

-- AddForeignKey
ALTER TABLE "dwell"."user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "dwell"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dwell"."user_roles" ADD CONSTRAINT "user_roles_role_code_fkey" FOREIGN KEY ("role_code") REFERENCES "dwell"."roles"("code") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Role catalog: public registration may assign only TENANT or LANDLORD.
INSERT INTO "dwell"."roles" ("code") VALUES
('TENANT'), ('LANDLORD'), ('ENTERPRISE_HR'), ('ADMIN'), ('COLLABORATOR');

-- Defense in depth: credentials must never be reachable via Supabase's Data API.
ALTER TABLE "dwell"."users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "dwell"."roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "dwell"."user_roles" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA "dwell" FROM PUBLIC;
