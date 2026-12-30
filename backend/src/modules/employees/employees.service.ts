import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import type {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from './employees.schema';

const ALLOWED_SORT_FIELDS = ['employeeCode', 'designation', 'hireDate', 'createdAt'] as const;

export async function listEmployees(
  organizationId: string,
  query: ListEmployeesQuery
) {
  const { page, limit, sortBy, sortOrder, search, departmentId, shiftId, isActive } =
    query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.EmployeeWhereInput = {
    organizationId,
    deletedAt: null,
    ...(departmentId ? { departmentId } : {}),
    ...(shiftId ? { shiftId } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { employeeCode: { contains: search, mode: 'insensitive' } },
            { designation: { contains: search, mode: 'insensitive' } },
            { user: { firstName: { contains: search, mode: 'insensitive' } } },
            { user: { lastName: { contains: search, mode: 'insensitive' } } },
            { user: { email: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.employee.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        department: { select: { id: true, name: true, code: true } },
        shift: { select: { id: true, name: true, startTime: true, endTime: true } },
      },
    }),
    prisma.employee.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getEmployeeById(organizationId: string, id: string) {
  const employee = await prisma.employee.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: {
      user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } },
      department: { select: { id: true, name: true, code: true } },
      shift: { select: { id: true, name: true, startTime: true, endTime: true } },
    },
  });
  if (!employee) {
    throw new AppError('Employee not found', 404, 'NOT_FOUND');
  }
  return employee;
}

export async function createEmployee(
  organizationId: string,
  input: CreateEmployeeInput
) {
  const membership = await prisma.membership.findFirst({
    where: { organizationId, userId: input.userId, deletedAt: null },
  });
  if (!membership) {
    throw new AppError('User is not a member of this organization', 400, 'INVALID_USER');
  }

  return prisma.employee.create({
    data: {
      organizationId,
      userId: input.userId,
      departmentId: input.departmentId,
      shiftId: input.shiftId,
      employeeCode: input.employeeCode,
      designation: input.designation,
      hireDate: input.hireDate,
    },
    include: {
      user: { select: { id: true, email: true, firstName: true, lastName: true } },
      department: { select: { id: true, name: true, code: true } },
    },
  });
}

export async function updateEmployee(
  organizationId: string,
  id: string,
  input: UpdateEmployeeInput
) {
  await getEmployeeById(organizationId, id);
  return prisma.employee.update({
    where: { id },
    data: input,
  });
}

export async function deleteEmployee(organizationId: string, id: string) {
  await getEmployeeById(organizationId, id);
  return prisma.employee.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}
