import { z } from 'zod';
import type { PaginationMeta } from './response';

export const baseListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.string().trim().min(1).max(50).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().trim().max(120).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export type BaseListQuery = z.infer<typeof baseListQuerySchema>;

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid UUID identifier'),
});

export function getPaginationArgs(page: number, limit: number): { skip: number; take: number } {
  return {
    skip: (page - 1) * limit,
    take: limit,
  };
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number
): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function resolveSortOrder(
  sortBy: string,
  sortOrder: 'asc' | 'desc',
  allowedFields: readonly string[],
  fallbackField = 'createdAt'
): Record<string, 'asc' | 'desc'> {
  const field = allowedFields.includes(sortBy) ? sortBy : fallbackField;
  return { [field]: sortOrder };
}
