import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import type {
  CreateClassInput,
  ListClassesQuery,
  UpdateClassInput,
} from './classes.schema';

const ALLOWED_SORT_FIELDS = ['name', 'code', 'academicYear', 'createdAt'] as const;

export async function listClasses(organizationId: string, query: ListClassesQuery) {
  const { page, limit, sortBy, sortOrder, search, departmentId, academicYear, isActive } =
    query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.ClassWhereInput = {
    organizationId,
    deletedAt: null,
    ...(departmentId ? { departmentId } : {}),
    ...(academicYear ? { academicYear } : {}),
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
    prisma.class.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        department: { select: { id: true, name: true, code: true } },
        _count: { select: { batches: true, students: true } },
      },
    }),
    prisma.class.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getClassById(organizationId: string, id: string) {
  const item = await prisma.class.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: {
      department: { select: { id: true, name: true, code: true } },
      batches: { where: { deletedAt: null } },
      _count: { select: { students: true } },
    },
  });
  if (!item) {
    throw new AppError('Class not found', 404, 'NOT_FOUND');
  }
  return item;
}

export async function createClass(organizationId: string, input: CreateClassInput) {
  return prisma.class.create({
    data: {
      organizationId,
      departmentId: input.departmentId,
      name: input.name,
      code: input.code,
      academicYear: input.academicYear,
    },
    include: {
      department: { select: { id: true, name: true, code: true } },
    },
  });
}

export async function updateClass(
  organizationId: string,
  id: string,
  input: UpdateClassInput
) {
  await getClassById(organizationId, id);
  return prisma.class.update({
    where: { id },
    data: input,
  });
}

export async function deleteClass(organizationId: string, id: string) {
  await getClassById(organizationId, id);
  return prisma.class.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}
