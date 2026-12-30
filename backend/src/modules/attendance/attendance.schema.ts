import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listAttendanceQuerySchema = baseListQuerySchema.extend({
  userId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  scheduleId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
  status: z.enum(['PRESENT', 'LATE', 'ABSENT', 'HALF_DAY', 'EXCUSED']).optional(),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']).optional(),
  isMissingCheckOut: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});

export const createAttendanceSchema = z.object({
  userId: z.string().uuid(),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']),
  attendanceDate: z.coerce.date(),
  sessionKey: z.string().min(1).max(80).default('DEFAULT'),
  locationId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
  scheduleId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  status: z.enum(['PRESENT', 'LATE', 'ABSENT', 'HALF_DAY', 'EXCUSED']).default('PRESENT'),
  source: z.enum(['QR_SCAN', 'MANUAL', 'CORRECTION']).default('MANUAL'),
  checkInAt: z.coerce.date().optional(),
  checkOutAt: z.coerce.date().optional(),
  breakMinutes: z.coerce.number().int().min(0).max(480).default(0),
  notes: z.string().max(500).optional(),
});

export const checkInSchema = z.object({
  shiftId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  notes: z.string().max(500).optional(),
});

export const checkOutSchema = z.object({
  attendanceRecordId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
  breakMinutes: z.coerce.number().int().min(0).max(480).optional(),
  notes: z.string().max(500).optional(),
});

export const updateAttendanceStatusSchema = z.object({
  status: z.enum(['PRESENT', 'LATE', 'ABSENT', 'HALF_DAY', 'EXCUSED']),
  notes: z.string().max(500).optional(),
});

export const bulkSessionAttendanceSchema = z.object({
  attendanceDate: z.coerce.date(),
  scheduleId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']).default('STUDENT'),
  entries: z
    .array(
      z.object({
        userId: z.string().uuid(),
        status: z.enum(['PRESENT', 'LATE', 'ABSENT', 'HALF_DAY', 'EXCUSED']),
        notes: z.string().max(500).optional(),
      })
    )
    .min(1)
    .max(200),
});

export const createCorrectionSchema = z.object({
  attendanceRecordId: z.string().uuid(),
  requestedCheckIn: z.coerce.date().optional(),
  requestedCheckOut: z.coerce.date().optional(),
  requestedStatus: z
    .enum(['PRESENT', 'LATE', 'ABSENT', 'HALF_DAY', 'EXCUSED'])
    .optional(),
  reason: z.string().min(3).max(1000),
});

export const reviewCorrectionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewNote: z.string().max(500).optional(),
});

export type ListAttendanceQuery = z.infer<typeof listAttendanceQuerySchema>;
export type CreateAttendanceInput = z.infer<typeof createAttendanceSchema>;
export type CheckInInput = z.infer<typeof checkInSchema>;
export type CheckOutInput = z.infer<typeof checkOutSchema>;
export type UpdateAttendanceStatusInput = z.infer<typeof updateAttendanceStatusSchema>;
export type BulkSessionAttendanceInput = z.infer<typeof bulkSessionAttendanceSchema>;
export type CreateCorrectionInput = z.infer<typeof createCorrectionSchema>;
export type ReviewCorrectionInput = z.infer<typeof reviewCorrectionSchema>;
