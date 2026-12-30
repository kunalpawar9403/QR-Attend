import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listParentsQuerySchema = baseListQuerySchema;

export const createParentSchema = z.object({
  userId: z.string().uuid(),
  relationLabel: z.string().max(40).optional(),
});

export const updateParentSchema = z.object({
  relationLabel: z.string().max(40).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const linkStudentSchema = z.object({
  studentId: z.string().uuid(),
  isPrimary: z.boolean().default(false),
});

export type ListParentsQuery = z.infer<typeof listParentsQuerySchema>;
export type CreateParentInput = z.infer<typeof createParentSchema>;
export type UpdateParentInput = z.infer<typeof updateParentSchema>;
export type LinkStudentInput = z.infer<typeof linkStudentSchema>;
