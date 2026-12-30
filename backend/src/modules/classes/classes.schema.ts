import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listClassesQuerySchema = baseListQuerySchema.extend({
  departmentId: z.string().uuid().optional(),
  academicYear: z.string().max(30).optional(),
});

export const createClassSchema = z.object({
  departmentId: z.string().uuid().optional(),
  name: z.string().min(1).max(120),
  code: z.string().min(1).max(40),
  academicYear: z.string().max(30).optional(),
});

export const updateClassSchema = createClassSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type ListClassesQuery = z.infer<typeof listClassesQuerySchema>;
export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
