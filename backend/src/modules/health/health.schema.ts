import { z } from 'zod';

export const healthQuerySchema = z.object({
  deep: z
    .enum(['true', 'false'])
    .optional()
    .default('true'),
});

export type HealthQuery = z.infer<typeof healthQuerySchema>;
