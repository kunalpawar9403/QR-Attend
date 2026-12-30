import type { AttendanceRecord } from './domain';

export type FaceEnrollmentStatus =
  | 'NOT_ENROLLED'
  | 'CONSENT_PENDING'
  | 'ENROLLMENT_PENDING'
  | 'ACTIVE'
  | 'REJECTED'
  | 'REVOKED'
  | 'EXPIRED';

export type FaceAttemptStatus =
  | 'PASSED'
  | 'FAILED_NO_FACE'
  | 'FAILED_MULTIPLE_FACES'
  | 'FAILED_LOW_QUALITY'
  | 'FAILED_LIVENESS'
  | 'FAILED_MISMATCH'
  | 'FAILED_EXPIRED'
  | 'FAILED_SERVICE_UNAVAILABLE';

export interface FaceEnrollmentRecord {
  id: string;
  userId?: string;
  status: FaceEnrollmentStatus;
  modelVersion: string;
  encryptionKeyVersion: string;
  consentVersion: string | null;
  consentedAt: string | null;
  enrolledAt: string | null;
  revokedAt: string | null;
  expiresAt?: string | null;
  updatedAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface FaceConsentRecord {
  id: string;
  consentVersion: string;
  isMinor: boolean;
  guardianName: string | null;
  consentedAt: string;
}

export interface FaceEnrollmentStatusResponse {
  status: FaceEnrollmentStatus;
  enrollment: FaceEnrollmentRecord | null;
  activeConsent: FaceConsentRecord | null;
  qrFaceRequired: boolean;
  requiresGuardianConsentForMinors: boolean;
}

export interface FaceVerificationSession {
  id: string;
  nonce: string;
  livenessChallenge: {
    action: string;
    nonce: string;
  };
  expiresAt: string;
  maxAttempts: number;
}

export interface ValidateQrForFaceResponse {
  verificationSession: FaceVerificationSession;
  qrLabel: string;
  locationName: string | null;
  padProtectionLevel: 'INTERNAL_PAD_V1' | 'LIMITED_PROTOTYPE';
}

export interface VerifyFaceAttendanceResponse {
  record: AttendanceRecord;
  padProtectionLevel: 'INTERNAL_PAD_V1' | 'LIMITED_PROTOTYPE';
  message: string;
}

export interface FaceVerificationAttemptItem {
  id: string;
  userId: string;
  verificationSessionId: string;
  status: FaceAttemptStatus;
  failureReasonCode: string | null;
  livenessResult: string | null;
  protectionLevel: string;
  modelVersion: string;
  createdAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface FaceSystemHealth {
  providerName: string;
  modelVersion: string;
  serviceAvailable: boolean;
  serviceDetail: string;
  padMode: 'INTERNAL_SERVICE' | 'LIMITED_PROTOTYPE';
  padProtectionLevel: 'INTERNAL_PAD_V1' | 'LIMITED_PROTOTYPE';
  encryptionKeyConfigured: boolean;
  encryptionKeyVersion: string;
  similarityThreshold: number;
}
