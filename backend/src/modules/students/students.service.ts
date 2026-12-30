import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import type {
  CreateStudentInput,
  ListStudentsQuery,
  UpdateStudentInput,
} from './students.schema';

const ALLOWED_SORT_FIELDS = ['studentCode', 'rollNumber', 'enrollmentDate', 'createdAt'] as const;

export async function listStudents(organizationId: string, query: ListStudentsQuery) {
  const { page, limit, sortBy, sortOrder, search, classId, batchId, isActive } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.StudentWhereInput = {
    organizationId,
    deletedAt: null,
    ...(classId ? { classId } : {}),
    ...(batchId ? { batchId } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { studentCode: { contains: search, mode: 'insensitive' } },
            { rollNumber: { contains: search, mode: 'insensitive' } },
            { user: { firstName: { contains: search, mode: 'insensitive' } } },
            { user: { lastName: { contains: search, mode: 'insensitive' } } },
            { user: { email: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.student.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        class: { select: { id: true, name: true, code: true } },
        batch: { select: { id: true, name: true, code: true } },
      },
    }),
    prisma.student.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getStudentById(organizationId: string, id: string) {
  const student = await prisma.student.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: {
      user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } },
      class: { select: { id: true, name: true, code: true } },
      batch: { select: { id: true, name: true, code: true } },
      studentParents: {
        include: {
          parent: {
            include: {
              user: { select: { id: true, email: true, firstName: true, lastName: true } },
            },
          },
        },
      },
    },
  });
  if (!student) {
    throw new AppError('Student not found', 404, 'NOT_FOUND');
  }
  return student;
}

export async function createStudent(organizationId: string, input: CreateStudentInput) {
  const membership = await prisma.membership.findFirst({
    where: { organizationId, userId: input.userId, deletedAt: null },
  });
  if (!membership) {
    throw new AppError('User is not a member of this organization', 400, 'INVALID_USER');
  }

  return prisma.student.create({
    data: {
      organizationId,
      userId: input.userId,
      classId: input.classId,
      batchId: input.batchId,
      studentCode: input.studentCode,
      rollNumber: input.rollNumber,
      enrollmentDate: input.enrollmentDate,
    },
    include: {
      user: { select: { id: true, email: true, firstName: true, lastName: true } },
      class: { select: { id: true, name: true, code: true } },
      batch: { select: { id: true, name: true, code: true } },
    },
  });
}

export async function updateStudent(
  organizationId: string,
  id: string,
  input: UpdateStudentInput
) {
  await getStudentById(organizationId, id);
  return prisma.student.update({
    where: { id },
    data: input,
  });
}

export async function deleteStudent(organizationId: string, id: string) {
  await getStudentById(organizationId, id);
  return prisma.student.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}
