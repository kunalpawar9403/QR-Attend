import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listStudentsQuerySchema = baseListQuerySchema.extend({
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
});

export const createStudentSchema = z.object({
  userId: z.string().uuid(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  studentCode: z.string().min(1).max(50),
  rollNumber: z.string().max(40).optional(),
  enrollmentDate: z.coerce.date().optional(),
});

export const updateStudentSchema = createStudentSchema
  .omit({ userId: true })
  .partial()
  .extend({
    isActive: z.boolean().optional(),
  });

export type ListStudentsQuery = z.infer<typeof listStudentsQuerySchema>;
export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
