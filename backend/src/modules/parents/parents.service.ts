import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import type {
  CreateParentInput,
  LinkStudentInput,
  ListParentsQuery,
  UpdateParentInput,
} from './parents.schema';

const ALLOWED_SORT_FIELDS = ['relationLabel', 'createdAt'] as const;

export async function listParents(organizationId: string, query: ListParentsQuery) {
  const { page, limit, sortBy, sortOrder, search, isActive } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.ParentWhereInput = {
    organizationId,
    deletedAt: null,
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { relationLabel: { contains: search, mode: 'insensitive' } },
            { user: { firstName: { contains: search, mode: 'insensitive' } } },
            { user: { lastName: { contains: search, mode: 'insensitive' } } },
            { user: { email: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.parent.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } },
        studentParents: {
          include: {
            student: {
              select: {
                id: true,
                studentCode: true,
                user: { select: { firstName: true, lastName: true } },
              },
            },
          },
        },
      },
    }),
    prisma.parent.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getParentById(organizationId: string, id: string) {
  const parent = await prisma.parent.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: {
      user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } },
      studentParents: {
        include: {
          student: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      },
    },
  });
  if (!parent) {
    throw new AppError('Parent not found', 404, 'NOT_FOUND');
  }
  return parent;
}

export async function createParent(organizationId: string, input: CreateParentInput) {
  const membership = await prisma.membership.findFirst({
    where: { organizationId, userId: input.userId, deletedAt: null },
  });
  if (!membership) {
    throw new AppError('User is not a member of this organization', 400, 'INVALID_USER');
  }

  return prisma.parent.create({
    data: {
      organizationId,
      userId: input.userId,
      relationLabel: input.relationLabel,
    },
    include: {
      user: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
  });
}

export async function updateParent(
  organizationId: string,
  id: string,
  input: UpdateParentInput
) {
  await getParentById(organizationId, id);
  return prisma.parent.update({
    where: { id },
    data: input,
  });
}

export async function deleteParent(organizationId: string, id: string) {
  await getParentById(organizationId, id);
  return prisma.parent.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}

export async function linkStudentToParent(
  organizationId: string,
  parentId: string,
  input: LinkStudentInput
) {
  await getParentById(organizationId, parentId);
  const student = await prisma.student.findFirst({
    where: { id: input.studentId, organizationId, deletedAt: null },
  });
  if (!student) {
    throw new AppError('Student not found in this organization', 404, 'STUDENT_NOT_FOUND');
  }

  return prisma.studentParent.create({
    data: {
      organizationId,
      parentId,
      studentId: input.studentId,
      isPrimary: input.isPrimary,
    },
  });
}
