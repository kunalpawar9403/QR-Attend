-- Stage 11: Encrypted Biometric Face Enrollment, Consent & Verification Tables

CREATE TYPE "FaceEnrollmentStatus" AS ENUM (
  'NOT_ENROLLED',
  'CONSENT_PENDING',
  'ENROLLMENT_PENDING',
  'ACTIVE',
  'REJECTED',
  'REVOKED',
  'EXPIRED'
);

CREATE TYPE "FaceVerificationSessionStatus" AS ENUM (
  'PENDING',
  'VERIFIED',
  'FAILED',
  'EXPIRED',
  'CONSUMED'
);

CREATE TYPE "FaceAttemptStatus" AS ENUM (
  'PASSED',
  'FAILED_NO_FACE',
  'FAILED_MULTIPLE_FACES',
  'FAILED_LOW_QUALITY',
  'FAILED_LIVENESS',
  'FAILED_MISMATCH',
  'FAILED_EXPIRED',
  'FAILED_SERVICE_UNAVAILABLE'
);

CREATE TABLE "face_enrollments" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "encryptedTemplate" TEXT,
  "encryptionIv" VARCHAR(64),
  "encryptionAuthTag" VARCHAR(64),
  "encryptionKeyVersion" VARCHAR(32) NOT NULL DEFAULT 'v1',
  "modelVersion" VARCHAR(64) NOT NULL DEFAULT 'arcface-r100-v1',
  "status" "FaceEnrollmentStatus" NOT NULL DEFAULT 'NOT_ENROLLED',
  "consentVersion" VARCHAR(32),
  "consentedAt" TIMESTAMPTZ(6),
  "enrolledAt" TIMESTAMPTZ(6),
  "revokedAt" TIMESTAMPTZ(6),
  "expiresAt" TIMESTAMPTZ(6),
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "face_enrollments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "face_enrollments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "face_enrollments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "face_enrollments_organizationId_userId_key" ON "face_enrollments"("organizationId", "userId");
CREATE INDEX "face_enrollments_organizationId_status_idx" ON "face_enrollments"("organizationId", "status");

CREATE TABLE "face_consents" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "consentVersion" VARCHAR(32) NOT NULL,
  "isMinor" BOOLEAN NOT NULL DEFAULT false,
  "guardianName" VARCHAR(150),
  "guardianEmail" VARCHAR(255),
  "consentedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "withdrawnAt" TIMESTAMPTZ(6),
  "deletionRequestedAt" TIMESTAMPTZ(6),
  "deletedAt" TIMESTAMPTZ(6),
  "ipAddress" VARCHAR(64),
  "userAgent" VARCHAR(500),
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "face_consents_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "face_consents_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "face_consents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "face_consents_organizationId_userId_withdrawnAt_idx" ON "face_consents"("organizationId", "userId", "withdrawnAt");

CREATE TABLE "face_verification_sessions" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "qrCodeId" UUID NOT NULL,
  "qrChallengeId" UUID,
  "nonce" VARCHAR(128) NOT NULL,
  "livenessChallenge" JSONB NOT NULL DEFAULT '{}',
  "status" "FaceVerificationSessionStatus" NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMPTZ(6) NOT NULL,
  "consumedAt" TIMESTAMPTZ(6),
  "attemptCount" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 3,
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "face_verification_sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "face_verification_sessions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "face_verification_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "face_verification_sessions_qrCodeId_fkey" FOREIGN KEY ("qrCodeId") REFERENCES "qr_codes"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "face_verification_sessions_qrChallengeId_fkey" FOREIGN KEY ("qrChallengeId") REFERENCES "qr_challenges"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "face_verification_sessions_nonce_key" ON "face_verification_sessions"("nonce");
CREATE INDEX "face_verification_sessions_organizationId_userId_status_idx" ON "face_verification_sessions"("organizationId", "userId", "status");
CREATE INDEX "face_verification_sessions_expiresAt_idx" ON "face_verification_sessions"("expiresAt");

CREATE TABLE "face_verification_attempts" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "verificationSessionId" UUID NOT NULL,
  "status" "FaceAttemptStatus" NOT NULL,
  "failureReasonCode" VARCHAR(64),
  "livenessResult" VARCHAR(64),
  "protectionLevel" VARCHAR(64) NOT NULL DEFAULT 'INTERNAL_PAD_V1',
  "modelVersion" VARCHAR(64) NOT NULL,
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "face_verification_attempts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "face_verification_attempts_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "face_verification_attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "face_verification_attempts_verificationSessionId_fkey" FOREIGN KEY ("verificationSessionId") REFERENCES "face_verification_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "face_verification_attempts_organizationId_userId_createdAt_idx" ON "face_verification_attempts"("organizationId", "userId", "createdAt");
CREATE INDEX "face_verification_attempts_verificationSessionId_idx" ON "face_verification_attempts"("verificationSessionId");

ALTER TABLE "attendance_records"
  ADD COLUMN "faceVerificationSessionId" UUID;

CREATE UNIQUE INDEX "attendance_records_faceVerificationSessionId_key" ON "attendance_records"("faceVerificationSessionId");

ALTER TABLE "attendance_records"
  ADD CONSTRAINT "attendance_records_faceVerificationSessionId_fkey"
  FOREIGN KEY ("faceVerificationSessionId") REFERENCES "face_verification_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Tenant Row-Level Security
ALTER TABLE "face_enrollments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "face_consents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "face_verification_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "face_verification_attempts" ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_face_enrollments ON "face_enrollments"
  USING ("organizationId"::text = current_setting('app.current_organization_id', true));

CREATE POLICY tenant_isolation_face_consents ON "face_consents"
  USING ("organizationId"::text = current_setting('app.current_organization_id', true));

CREATE POLICY tenant_isolation_face_verification_sessions ON "face_verification_sessions"
  USING ("organizationId"::text = current_setting('app.current_organization_id', true));

CREATE POLICY tenant_isolation_face_verification_attempts ON "face_verification_attempts"
  USING ("organizationId"::text = current_setting('app.current_organization_id', true));
