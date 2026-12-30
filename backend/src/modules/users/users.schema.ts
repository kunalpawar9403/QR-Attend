import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listUsersQuerySchema = baseListQuerySchema.extend({
  roleId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'INVITED', 'SUSPENDED']).optional(),
});

export const createUserSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  phone: z.string().max(30).optional(),
  roleId: z.string().uuid(),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().max(30).nullable().optional(),
  roleId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'INVITED', 'SUSPENDED']).optional(),
});

export const suspendUserSchema = z.object({
  reason: z.string().min(3).max(500).optional(),
});

export const listRegistrationsQuerySchema = baseListQuerySchema.extend({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
});

export const approveRegistrationSchema = z.object({
  code: z.string().trim().min(1).max(50).optional(),
  departmentId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
  designation: z.string().trim().max(100).optional(),
});

export const rejectRegistrationSchema = z.object({
  reason: z.string().trim().min(3).max(500).optional(),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type SuspendUserInput = z.infer<typeof suspendUserSchema>;
export type ListRegistrationsQuery = z.infer<typeof listRegistrationsQuerySchema>;
export type ApproveRegistrationInput = z.infer<typeof approveRegistrationSchema>;
export type RejectRegistrationInput = z.infer<typeof rejectRegistrationSchema>;
