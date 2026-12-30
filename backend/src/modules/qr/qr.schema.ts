import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listQrCodesQuerySchema = baseListQuerySchema.extend({
  type: z.enum(['STATIC_LOCATION', 'DYNAMIC_SESSION', 'CHECK_IN_OUT']).optional(),
  locationId: z.string().uuid().optional(),
});

export const createQrCodeSchema = z.object({
  label: z.string().min(1).max(120),
  type: z.enum(['STATIC_LOCATION', 'DYNAMIC_SESSION', 'CHECK_IN_OUT']).default('DYNAMIC_SESSION'),
  locationId: z.string().uuid().optional(),
  scheduleId: z.string().uuid().optional(),
  expiresAt: z.coerce.date().optional(),
});

export const updateQrCodeSchema = createQrCodeSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const createChallengeSchema = z.object({
  qrCodeId: z.string().uuid(),
  ttlSeconds: z.coerce.number().int().min(30).max(60).default(45),
});

export const verifyQrScanSchema = z.object({
  token: z.string().min(16).max(255),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export type ListQrCodesQuery = z.infer<typeof listQrCodesQuerySchema>;
export type CreateQrCodeInput = z.infer<typeof createQrCodeSchema>;
export type UpdateQrCodeInput = z.infer<typeof updateQrCodeSchema>;
export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
export type VerifyQrScanInput = z.infer<typeof verifyQrScanSchema>;
