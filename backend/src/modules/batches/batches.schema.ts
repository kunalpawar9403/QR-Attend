import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listBatchesQuerySchema = baseListQuerySchema.extend({
  classId: z.string().uuid().optional(),
});

export const createBatchSchema = z.object({
  classId: z.string().uuid(),
  name: z.string().min(1).max(120),
  code: z.string().min(1).max(40),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const updateBatchSchema = createBatchSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type ListBatchesQuery = z.infer<typeof listBatchesQuerySchema>;
export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type UpdateBatchInput = z.infer<typeof updateBatchSchema>;
