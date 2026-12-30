import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const attendanceBusinessRulesSchema = z.object({
  workingDays: z.array(z.number().int().min(0).max(6)).optional(),
  graceMinutes: z.number().int().min(0).max(180).optional(),
  lateThresholdMinutes: z.number().int().min(0).max(180).optional(),
  halfDayThresholdMinutes: z.number().int().min(30).max(720).optional(),
  standardWorkMinutes: z.number().int().min(60).max(960).optional(),
  defaultBreakMinutes: z.number().int().min(0).max(240).optional(),
  attendanceCutoffTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Expected HH:MM')
    .optional(),
  requireCheckOut: z.boolean().optional(),
  allowMultipleShifts: z.boolean().optional(),
});

export const updateOrgSettingsSchema = z.object({
  timezone: z.string().min(1).max(64).optional(),
  settings: attendanceBusinessRulesSchema.passthrough().optional(),
});

export const createLocationSchema = z.object({
  name: z.string().min(1).max(120),
  code: z.string().min(1).max(40),
  address: z.string().max(255).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  radiusMeters: z.number().int().min(10).max(10000).default(100),
});

export const createShiftSchema = z.object({
  name: z.string().min(1).max(100),
  startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Expected HH:MM or HH:MM:SS'),
  endTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Expected HH:MM or HH:MM:SS'),
  graceMinutes: z.number().int().min(0).max(180).default(15),
});

export const createHolidaySchema = z.object({
  name: z.string().min(1).max(120),
  date: z.coerce.date(),
  isRecurring: z.boolean().default(false),
  description: z.string().max(255).optional(),
});

export const updateLocationSchema = createLocationSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const updateShiftSchema = createShiftSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const updateHolidaySchema = createHolidaySchema.partial();

export const createScheduleSchema = z.object({
  name: z.string().min(1).max(120),
  departmentId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Expected HH:MM or HH:MM:SS'),
  endTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Expected HH:MM or HH:MM:SS'),
});

export const updateScheduleSchema = createScheduleSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const listSettingsQuerySchema = baseListQuerySchema;

export type UpdateOrgSettingsInput = z.infer<typeof updateOrgSettingsSchema>;
export type CreateLocationInput = z.infer<typeof createLocationSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;
export type CreateShiftInput = z.infer<typeof createShiftSchema>;
export type UpdateShiftInput = z.infer<typeof updateShiftSchema>;
export type CreateHolidayInput = z.infer<typeof createHolidaySchema>;
export type UpdateHolidayInput = z.infer<typeof updateHolidaySchema>;
export type CreateScheduleInput = z.infer<typeof createScheduleSchema>;
export type UpdateScheduleInput = z.infer<typeof updateScheduleSchema>;
export type ListSettingsQuery = z.infer<typeof listSettingsQuerySchema>;
