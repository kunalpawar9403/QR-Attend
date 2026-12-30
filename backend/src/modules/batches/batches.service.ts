import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import type {
  CreateBatchInput,
  ListBatchesQuery,
  UpdateBatchInput,
} from './batches.schema';

const ALLOWED_SORT_FIELDS = ['name', 'code', 'startDate', 'createdAt'] as const;

export async function listBatches(organizationId: string, query: ListBatchesQuery) {
  const { page, limit, sortBy, sortOrder, search, classId, isActive } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.BatchWhereInput = {
    organizationId,
    deletedAt: null,
    ...(classId ? { classId } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { code: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.batch.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        class: { select: { id: true, name: true, code: true } },
        _count: { select: { students: true } },
      },
    }),
    prisma.batch.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getBatchById(organizationId: string, id: string) {
  const batch = await prisma.batch.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: {
      class: { select: { id: true, name: true, code: true } },
      _count: { select: { students: true } },
    },
  });
  if (!batch) {
    throw new AppError('Batch not found', 404, 'NOT_FOUND');
  }
  return batch;
}

export async function createBatch(organizationId: string, input: CreateBatchInput) {
  const cls = await prisma.class.findFirst({
    where: { id: input.classId, organizationId, deletedAt: null },
  });
  if (!cls) {
    throw new AppError('Class not found in this organization', 404, 'CLASS_NOT_FOUND');
  }

  return prisma.batch.create({
    data: {
      organizationId,
      classId: input.classId,
      name: input.name,
      code: input.code,
      startDate: input.startDate,
      endDate: input.endDate,
    },
    include: {
      class: { select: { id: true, name: true, code: true } },
    },
  });
}

export async function updateBatch(
  organizationId: string,
  id: string,
  input: UpdateBatchInput
) {
  await getBatchById(organizationId, id);
  return prisma.batch.update({
    where: { id },
    data: input,
  });
}

export async function deleteBatch(organizationId: string, id: string) {
  await getBatchById(organizationId, id);
  return prisma.batch.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}
