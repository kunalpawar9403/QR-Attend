-- ==============================================================================
-- QR Attend - Registration Requests, Organization Join Codes & Approval Workflow
-- ==============================================================================

-- AlterEnum: MembershipStatus
ALTER TYPE "MembershipStatus" ADD VALUE IF NOT EXISTS 'PENDING';
ALTER TYPE "MembershipStatus" ADD VALUE IF NOT EXISTS 'REJECTED';

-- CreateEnum: RegistrationStatus
CREATE TYPE "RegistrationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable: organizations
ALTER TABLE "organizations"
  ADD COLUMN IF NOT EXISTS "joinCode" VARCHAR(32);

CREATE UNIQUE INDEX IF NOT EXISTS "organizations_joinCode_key"
  ON "organizations"("joinCode");

-- Backfill existing organizations with deterministic unique join codes
UPDATE "organizations"
SET "joinCode" = UPPER(SUBSTRING(REPLACE("id"::text, '-', '') FROM 1 FOR 8))
WHERE "joinCode" IS NULL;

-- CreateTable: registration_requests
CREATE TABLE IF NOT EXISTS "registration_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organizationId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "requestedSubjectType" "SubjectType" NOT NULL,
    "status" "RegistrationStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" VARCHAR(500),
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "registration_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "registration_requests_organizationId_userId_key"
  ON "registration_requests"("organizationId", "userId");
CREATE INDEX IF NOT EXISTS "registration_requests_organizationId_status_idx"
  ON "registration_requests"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "registration_requests_userId_status_idx"
  ON "registration_requests"("userId", "status");

ALTER TABLE "registration_requests"
  ADD CONSTRAINT "registration_requests_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "registration_requests"
  ADD CONSTRAINT "registration_requests_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "registration_requests"
  ADD CONSTRAINT "registration_requests_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Enable Row-Level Security on registration_requests
ALTER TABLE "registration_requests" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_policy ON "registration_requests";
CREATE POLICY tenant_isolation_policy ON "registration_requests"
  USING (
    NULLIF(current_setting('app.current_organization_id', true), '') IS NULL
    OR "organizationId" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    NULLIF(current_setting('app.current_organization_id', true), '') IS NULL
    OR "organizationId" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );
