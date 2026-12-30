import { z } from 'zod';
import { baseListQuerySchema } from '../../utils/pagination';

export const listOrganizationsQuerySchema = baseListQuerySchema.extend({
  type: z
    .enum([
      'CORPORATE',
      'SCHOOL',
      'COLLEGE',
      'COACHING',
      'UNIVERSITY',
      'TRAINING_CENTER',
      'OTHER',
    ])
    .optional(),
});

export const createOrganizationSchema = z.object({
  name: z.string().min(2).max(150),
  slug: z
    .string()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  type: z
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

export const updateOrganizationSchema = createOrganizationSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type ListOrganizationsQuery = z.infer<typeof listOrganizationsQuerySchema>;
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>;
