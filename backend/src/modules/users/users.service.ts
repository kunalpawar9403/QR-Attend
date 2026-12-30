import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import { withTenantRls } from '../../utils/rls';
import { hashPassword } from '../../utils/security';
import { dispatchNotificationSafe } from '../notifications/notification.service';
import type {
  ApproveRegistrationInput,
  CreateUserInput,
  ListRegistrationsQuery,
  ListUsersQuery,
  RejectRegistrationInput,
  UpdateUserInput,
} from './users.schema';

const ALLOWED_SORT_FIELDS = ['joinedAt', 'createdAt', 'status'] as const;

export async function listOrganizationUsers(
  organizationId: string,
  query: ListUsersQuery
) {
  const { page, limit, sortBy, sortOrder, search, roleId, status } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.MembershipWhereInput = {
    organizationId,
    deletedAt: null,
    ...(roleId ? { roleId } : {}),
    ...(status ? { status } : {}),
    user: {
      deletedAt: null,
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
  };

  const [items, total] = await prisma.$transaction([
    prisma.membership.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS, 'joinedAt'),
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            isActive: true,
            lastLoginAt: true,
          },
        },
        role: { select: { id: true, name: true } },
      },
    }),
    prisma.membership.count({ where }),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getOrganizationUser(organizationId: string, userId: string) {
  const membership = await prisma.membership.findFirst({
    where: { organizationId, userId, deletedAt: null },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          avatarUrl: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
        },
      },
      role: { select: { id: true, name: true, description: true } },
    },
  });

  if (!membership) {
    throw new AppError('User not found in this organization', 404, 'NOT_FOUND');
  }
  return membership;
}

export async function createOrganizationUser(
  organizationId: string,
  input: CreateUserInput
) {
  const role = await prisma.role.findFirst({
    where: { id: input.roleId, organizationId },
  });
  if (!role) {
    throw new AppError('Role not found in this organization', 404, 'ROLE_NOT_FOUND');
  }

  const normalizedEmail = input.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    const existingMembership = await prisma.membership.findFirst({
      where: { organizationId, userId: existingUser.id, deletedAt: null },
    });
    if (existingMembership) {
      throw new AppError('User is already a member of this organization', 409, 'ALREADY_MEMBER');
    }

    return prisma.membership.create({
      data: {
        organizationId,
        userId: existingUser.id,
        roleId: role.id,
        status: 'ACTIVE',
      },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true, phone: true },
        },
        role: { select: { id: true, name: true } },
      },
    });
  }

  const passwordHash = await hashPassword(input.password);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
      },
    });

    return tx.membership.create({
      data: {
        organizationId,
        userId: user.id,
        roleId: role.id,
        status: 'ACTIVE',
      },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true, phone: true },
        },
        role: { select: { id: true, name: true } },
      },
    });
  });
}

export async function updateOrganizationUser(
  organizationId: string,
  userId: string,
  input: UpdateUserInput
) {
  const membership = await getOrganizationUser(organizationId, userId);

  if (input.roleId) {
    const role = await prisma.role.findFirst({
      where: { id: input.roleId, organizationId },
    });
    if (!role) {
      throw new AppError('Role not found in this organization', 404, 'ROLE_NOT_FOUND');
    }
  }

  return prisma.$transaction(async (tx) => {
    if (input.firstName || input.lastName || input.phone !== undefined) {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(input.firstName ? { firstName: input.firstName } : {}),
          ...(input.lastName ? { lastName: input.lastName } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
        },
      });
    }

    return tx.membership.update({
      where: { id: membership.id },
      data: {
        ...(input.roleId ? { roleId: input.roleId } : {}),
        ...(input.status ? { status: input.status } : {}),
      },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true, phone: true },
        },
        role: { select: { id: true, name: true } },
      },
    });
  });
}

export async function removeOrganizationUser(organizationId: string, userId: string) {
  const membership = await getOrganizationUser(organizationId, userId);
  return prisma.membership.update({
    where: { id: membership.id },
    data: { deletedAt: new Date(), status: 'SUSPENDED' },
  });
}

export async function activateOrganizationUser(organizationId: string, userId: string) {
  const membership = await getOrganizationUser(organizationId, userId);
  const now = new Date();
  return prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { isActive: true, activatedAt: now, suspendedAt: null, suspensionReason: null },
      select: { id: true, email: true, isActive: true, activatedAt: true, suspendedAt: true },
    }),
    prisma.membership.update({
      where: { id: membership.id },
      data: { status: 'ACTIVE' },
    }),
  ]);
}

export async function suspendOrganizationUser(
  organizationId: string,
  userId: string,
  reason?: string
) {
  const membership = await getOrganizationUser(organizationId, userId);
  const now = new Date();
  return prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { suspendedAt: now, suspensionReason: reason ?? null },
      select: { id: true, email: true, isActive: true, suspendedAt: true, suspensionReason: true },
    }),
    prisma.membership.update({
      where: { id: membership.id },
      data: { status: 'SUSPENDED' },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
}

export async function listRegistrationRequests(
  organizationId: string,
  query: ListRegistrationsQuery
) {
  const { page, limit, status, search } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.RegistrationRequestWhereInput = {
    organizationId,
    ...(status ? { status } : {}),
    ...(search
      ? {
          user: {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
            ],
          },
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.registrationRequest.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            createdAt: true,
          },
        },
        reviewedBy: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    }),
    prisma.registrationRequest.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function approveRegistrationRequest(
  organizationId: string,
  requestId: string,
  reviewerId: string,
  input: ApproveRegistrationInput
) {
  const result = await withTenantRls(organizationId, async (tx) => {
    const reqRecord = await tx.registrationRequest.findFirst({
      where: { id: requestId, organizationId },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (!reqRecord) {
      throw new AppError('Registration request not found', 404, 'NOT_FOUND');
    }
    if (reqRecord.status !== 'PENDING') {
      throw new AppError(
        `Registration request has already been ${reqRecord.status.toLowerCase()}`,
        409,
        'ALREADY_PROCESSED'
      );
    }

    const role = await tx.role.findFirst({
      where: { organizationId, name: reqRecord.requestedSubjectType },
      select: { id: true },
    });
    if (!role) {
      throw new AppError(
        `Role ${reqRecord.requestedSubjectType} not found in organization`,
        500,
        'ROLE_NOT_FOUND'
      );
    }

    const now = new Date();

    const updatedRequest = await tx.registrationRequest.update({
      where: { id: reqRecord.id },
      data: {
        status: 'APPROVED',
        reviewedById: reviewerId,
        reviewedAt: now,
        rejectionReason: null,
      },
    });

    await tx.membership.upsert({
      where: {
        organizationId_userId: {
          organizationId,
          userId: reqRecord.userId,
        },
      },
      update: {
        roleId: role.id,
        status: 'ACTIVE',
        deletedAt: null,
        joinedAt: now,
      },
      create: {
        organizationId,
        userId: reqRecord.userId,
        roleId: role.id,
        status: 'ACTIVE',
      },
    });

    const autoCodePrefix =
      reqRecord.requestedSubjectType === 'EMPLOYEE' ? 'EMP' : 'STU';
    const generatedCode = `${autoCodePrefix}-${reqRecord.userId.slice(0, 8).toUpperCase()}`;

    if (reqRecord.requestedSubjectType === 'EMPLOYEE') {
      const existingEmployee = await tx.employee.findUnique({
        where: {
          organizationId_userId: { organizationId, userId: reqRecord.userId },
        },
      });
      if (!existingEmployee) {
        await tx.employee.create({
          data: {
            organizationId,
            userId: reqRecord.userId,
            employeeCode: input.code ?? generatedCode,
            departmentId: input.departmentId,
            shiftId: input.shiftId,
            designation: input.designation,
            isActive: true,
          },
        });
      } else if (existingEmployee.deletedAt || !existingEmployee.isActive) {
        await tx.employee.update({
          where: { id: existingEmployee.id },
          data: { deletedAt: null, isActive: true },
        });
      }
    } else {
      const existingStudent = await tx.student.findUnique({
        where: {
          organizationId_userId: { organizationId, userId: reqRecord.userId },
        },
      });
      if (!existingStudent) {
        await tx.student.create({
          data: {
            organizationId,
            userId: reqRecord.userId,
            studentCode: input.code ?? generatedCode,
            classId: input.classId,
            batchId: input.batchId,
            isActive: true,
          },
        });
      } else if (existingStudent.deletedAt || !existingStudent.isActive) {
        await tx.student.update({
          where: { id: existingStudent.id },
          data: { deletedAt: null, isActive: true },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: reviewerId,
        action: 'REGISTRATION_APPROVED',
        entityType: 'RegistrationRequest',
        entityId: reqRecord.id,
        payload: {
          applicantUserId: reqRecord.userId,
          requestedSubjectType: reqRecord.requestedSubjectType,
        },
      },
    });

    return updatedRequest;
  });

  void dispatchNotificationSafe({
    organizationId,
    userId: result.userId,
    type: 'ATTENDANCE_SUCCESS',
    title: 'Registration Approved',
    body: 'Your organization registration has been approved. You can now access attendance.',
    metadata: { registrationRequestId: result.id },
  });

  return result;
}

export async function rejectRegistrationRequest(
  organizationId: string,
  requestId: string,
  reviewerId: string,
  input: RejectRegistrationInput
) {
  return withTenantRls(organizationId, async (tx) => {
    const reqRecord = await tx.registrationRequest.findFirst({
      where: { id: requestId, organizationId },
    });

    if (!reqRecord) {
      throw new AppError('Registration request not found', 404, 'NOT_FOUND');
    }
    if (reqRecord.status !== 'PENDING') {
      throw new AppError(
        `Registration request has already been ${reqRecord.status.toLowerCase()}`,
        409,
        'ALREADY_PROCESSED'
      );
    }

    const now = new Date();

    const updatedRequest = await tx.registrationRequest.update({
      where: { id: reqRecord.id },
      data: {
        status: 'REJECTED',
        rejectionReason: input.reason ?? 'Rejected by organization administrator',
        reviewedById: reviewerId,
        reviewedAt: now,
      },
    });

    await tx.membership.updateMany({
      where: { organizationId, userId: reqRecord.userId },
      data: { status: 'REJECTED' },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: reviewerId,
        action: 'REGISTRATION_REJECTED',
        entityType: 'RegistrationRequest',
        entityId: reqRecord.id,
        payload: {
          applicantUserId: reqRecord.userId,
          reason: input.reason,
        },
      },
    });

    return updatedRequest;
  });
}
