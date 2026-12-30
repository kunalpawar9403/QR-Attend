import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  phone: z.string().trim().min(7).max(30).optional(),
  organizationName: z.string().min(2).max(150),
  organizationSlug: z
    .string()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens only'),
  organizationType: z
    .enum([
      'CORPORATE',
      'SCHOOL',
      'COLLEGE',
      'COACHING',
      'UNIVERSITY',
      'TRAINING_CENTER',
      'OTHER',
    ])
    .default('CORPORATE'),
  timezone: z.string().min(1).max(64).default('UTC'),
});

export const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(128),
  organizationId: z.string().uuid().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().max(255),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(32).max(255),
  newPassword: z.string().min(8).max(128),
});

export const switchOrganizationSchema = z.object({
  organizationId: z.string().uuid(),
});

export const joinOrganizationSchema = z.object({
  joinCode: z.string().trim().min(2).max(100),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(7).max(30),
  password: z.string().min(8).max(128),
  subjectType: z.enum(['EMPLOYEE', 'STUDENT']),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type JoinOrganizationInput = z.infer<typeof joinOrganizationSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type SwitchOrganizationInput = z.infer<typeof switchOrganizationSchema>;
