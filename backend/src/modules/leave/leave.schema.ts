import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listLeaveQuerySchema = baseListQuerySchema.extend({
  userId: z.string().uuid().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']).optional(),
});

export const createLeaveSchema = z.object({
  leaveType: z.string().min(1).max(60),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().min(3).max(1000),
});

export const reviewLeaveSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewNote: z.string().max(500).optional(),
});

export type ListLeaveQuery = z.infer<typeof listLeaveQuerySchema>;
export type CreateLeaveInput = z.infer<typeof createLeaveSchema>;
export type ReviewLeaveInput = z.infer<typeof reviewLeaveSchema>;
