import { z } from 'zod';

export const startEnrollmentSchema = z.object({
  consentVersion: z.string().min(1).max(32).default('2026.1'),
  accepted: z.literal(true, {
    errorMap: () => ({ message: 'Explicit biometric consent is required.' }),
  }),
  isMinor: z.boolean().default(false),
  guardianName: z.string().trim().min(2).max(150).optional(),
  guardianEmail: z.string().trim().email().max(255).optional(),
});

export const completeEnrollmentSchema = z.object({
  samplesBase64: z
    .array(z.string().min(100).max(2_000_000))
    .min(1, 'At least 1 face sample is required')
    .max(5, 'At most 5 face samples may be submitted'),
});

export const validateQrForFaceSchema = z.object({
  token: z.string().min(8).max(512),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']).optional(),
});

export const createFaceSessionSchema = z.object({
  qrCodeId: z.string().uuid(),
  qrChallengeId: z.string().uuid().optional(),
});

export const verifyFaceAttendanceSchema = z.object({
  verificationSessionId: z.string().uuid(),
  nonce: z.string().min(16).max(128),
  submittedChallengeNonce: z.string().min(8).max(128),
  framesBase64: z
    .array(z.string().min(100).max(2_000_000))
    .min(2, 'At least 2 live camera frames are required')
    .max(5),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']).optional(),
});

export const listFaceHistoryQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  userId: z.string().uuid().optional(),
  status: z
    .enum([
      'PASSED',
      'FAILED_NO_FACE',
      'FAILED_MULTIPLE_FACES',
      'FAILED_LOW_QUALITY',
      'FAILED_LIVENESS',
      'FAILED_MISMATCH',
      'FAILED_EXPIRED',
      'FAILED_SERVICE_UNAVAILABLE',
    ])
    .optional(),
});

export const listEnrollmentsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z
    .enum([
      'NOT_ENROLLED',
      'CONSENT_PENDING',
      'ENROLLMENT_PENDING',
      'ACTIVE',
      'REJECTED',
      'REVOKED',
      'EXPIRED',
    ])
    .optional(),
});

export const revokeEnrollmentSchema = z.object({
  userId: z.string().uuid().optional(),
  reason: z.string().trim().max(500).optional(),
});

export type StartEnrollmentInput = z.infer<typeof startEnrollmentSchema>;
export type CompleteEnrollmentInput = z.infer<typeof completeEnrollmentSchema>;
export type ValidateQrForFaceInput = z.infer<typeof validateQrForFaceSchema>;
export type CreateFaceSessionInput = z.infer<typeof createFaceSessionSchema>;
export type VerifyFaceAttendanceInput = z.infer<typeof verifyFaceAttendanceSchema>;
export type ListFaceHistoryQuery = z.infer<typeof listFaceHistoryQuerySchema>;
export type ListEnrollmentsQuery = z.infer<typeof listEnrollmentsQuerySchema>;
export type RevokeEnrollmentInput = z.infer<typeof revokeEnrollmentSchema>;
