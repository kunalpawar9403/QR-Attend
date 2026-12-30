import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listEmployeesQuerySchema = baseListQuerySchema.extend({
  departmentId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
});

export const createEmployeeSchema = z.object({
  userId: z.string().uuid(),
  departmentId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
  employeeCode: z.string().min(1).max(50),
  designation: z.string().max(100).optional(),
  hireDate: z.coerce.date().optional(),
});

export const updateEmployeeSchema = createEmployeeSchema
  .omit({ userId: true })
  .partial()
  .extend({
    isActive: z.boolean().optional(),
  });

export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
