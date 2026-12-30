import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import type {
  CreateDepartmentInput,
  ListDepartmentsQuery,
  UpdateDepartmentInput,
} from './departments.schema';

const ALLOWED_SORT_FIELDS = ['name', 'code', 'createdAt'] as const;

export async function listDepartments(
  organizationId: string,
  query: ListDepartmentsQuery
) {
  const { page, limit, sortBy, sortOrder, search, isActive } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.DepartmentWhereInput = {
    organizationId,
    deletedAt: null,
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
    prisma.department.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        _count: { select: { employees: true, classes: true } },
      },
    }),
    prisma.department.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getDepartmentById(organizationId: string, id: string) {
  const department = await prisma.department.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: {
      _count: { select: { employees: true, classes: true } },
    },
  });
  if (!department) {
    throw new AppError('Department not found', 404, 'NOT_FOUND');
  }
  return department;
}

export async function createDepartment(
  organizationId: string,
  input: CreateDepartmentInput
) {
  return prisma.department.create({
    data: {
      organizationId,
      name: input.name,
      code: input.code,
      description: input.description,
    },
  });
}

export async function updateDepartment(
  organizationId: string,
  id: string,
  input: UpdateDepartmentInput
) {
  await getDepartmentById(organizationId, id);
  return prisma.department.update({
    where: { id },
    data: input,
  });
}

export async function deleteDepartment(organizationId: string, id: string) {
  await getDepartmentById(organizationId, id);
  return prisma.department.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}
