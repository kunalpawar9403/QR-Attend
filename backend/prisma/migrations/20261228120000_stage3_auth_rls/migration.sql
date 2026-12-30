-- ==============================================================================
-- QR Attend - Stage 3: Authentication, Token Rotation & PostgreSQL RLS
-- ==============================================================================

-- AlterTable: users (account activation, suspension, and super admin flag)
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "isSuperAdmin" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "activatedAt" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "suspendedAt" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "suspensionReason" VARCHAR(500);

-- CreateTable: refresh_tokens
CREATE TABLE IF NOT EXISTS "refresh_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "tokenHash" VARCHAR(255) NOT NULL,
    "familyId" UUID NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "revokedAt" TIMESTAMPTZ(6),
    "replacedByTokenId" UUID,
    "ipAddress" VARCHAR(64),
    "userAgent" VARCHAR(500),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "refresh_tokens_tokenHash_key" ON "refresh_tokens"("tokenHash");
CREATE INDEX IF NOT EXISTS "refresh_tokens_userId_revokedAt_idx" ON "refresh_tokens"("userId", "revokedAt");
CREATE INDEX IF NOT EXISTS "refresh_tokens_familyId_idx" ON "refresh_tokens"("familyId");
CREATE INDEX IF NOT EXISTS "refresh_tokens_expiresAt_idx" ON "refresh_tokens"("expiresAt");
ALTER TABLE "refresh_tokens"
  ADD CONSTRAINT "refresh_tokens_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: password_reset_tokens
CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "tokenHash" VARCHAR(255) NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "usedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "password_reset_tokens_tokenHash_key" ON "password_reset_tokens"("tokenHash");
CREATE INDEX IF NOT EXISTS "password_reset_tokens_userId_usedAt_idx" ON "password_reset_tokens"("userId", "usedAt");
CREATE INDEX IF NOT EXISTS "password_reset_tokens_expiresAt_idx" ON "password_reset_tokens"("expiresAt");
ALTER TABLE "password_reset_tokens"
  ADD CONSTRAINT "password_reset_tokens_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ==============================================================================
-- PostgreSQL Row-Level Security (RLS) for Organization-Scoped Tables
-- ==============================================================================
-- When app.current_organization_id is set in a transaction/session, PostgreSQL
-- enforces tenant isolation at the database engine layer.
-- ==============================================================================

DO $$
DECLARE
  tbl TEXT;
  tenant_tables TEXT[] := ARRAY[
    'departments',
    'classes',
    'batches',
    'employees',
    'students',
    'parents',
    'student_parents',
    'locations',
    'shifts',
    'schedules',
    'qr_codes',
    'qr_challenges',
    'attendance_records',
    'leave_requests',
    'holidays',
    'attendance_corrections',
    'notifications',
    'audit_logs',
    'subscriptions'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_policy ON %I
       USING (
         NULLIF(current_setting(''app.current_organization_id'', true), '''') IS NULL
         OR "organizationId" = NULLIF(current_setting(''app.current_organization_id'', true), '''')::uuid
       )
       WITH CHECK (
         NULLIF(current_setting(''app.current_organization_id'', true), '''') IS NULL
         OR "organizationId" = NULLIF(current_setting(''app.current_organization_id'', true), '''')::uuid
       );',
      tbl
    );
  END LOOP;
END $$;
