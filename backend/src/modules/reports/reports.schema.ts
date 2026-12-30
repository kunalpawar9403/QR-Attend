import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const REPORT_TYPES = [
  'daily',
  'weekly',
  'monthly',
  'employee',
  'student',
  'department',
  'class',
  'batch',
  'late',
  'absence',
  'working_hours',
  'overtime',
  'leave',
] as const;

export type ReportType = (typeof REPORT_TYPES)[number];

export const attendanceSummaryQuerySchema = z.object({
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']).optional(),
  departmentId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
});

export const detailedReportQuerySchema = baseListQuerySchema.extend({
  reportType: z.enum(REPORT_TYPES).default('daily'),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']).optional(),
  departmentId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
});

export const exportReportQuerySchema = z.object({
  format: z.enum(['csv', 'xlsx', 'pdf']).default('csv'),
  reportType: z.enum(REPORT_TYPES).default('daily'),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']).optional(),
  departmentId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
});

export type AttendanceSummaryQuery = z.infer<typeof attendanceSummaryQuerySchema>;
export type DetailedReportQuery = z.infer<typeof detailedReportQuerySchema>;
export type ExportReportQuery = z.infer<typeof exportReportQuerySchema>;
