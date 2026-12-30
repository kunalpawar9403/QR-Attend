import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import { dispatchNotificationSafe } from '../notifications/notification.service';
import type {
  CreateLeaveInput,
  ListLeaveQuery,
  ReviewLeaveInput,
} from './leave.schema';

const ALLOWED_SORT_FIELDS = ['startDate', 'endDate', 'status', 'createdAt'] as const;

export async function listLeaveRequests(
  organizationId: string,
  query: ListLeaveQuery
) {
  const { page, limit, sortBy, sortOrder, userId, status, search } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.LeaveRequestWhereInput = {
    organizationId,
    deletedAt: null,
    ...(userId ? { userId } : {}),
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { leaveType: { contains: search, mode: 'insensitive' } },
            { reason: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.leaveRequest.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        reviewedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.leaveRequest.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function createLeaveRequest(
  organizationId: string,
  userId: string,
  input: CreateLeaveInput
) {
  if (input.endDate < input.startDate) {
    throw new AppError('End date cannot be before start date', 400, 'INVALID_DATE_RANGE');
  }

  return prisma.leaveRequest.create({
    data: {
      organizationId,
      userId,
      leaveType: input.leaveType,
      startDate: input.startDate,
      endDate: input.endDate,
      reason: input.reason,
    },
  });
}

export async function reviewLeaveRequest(
  organizationId: string,
  id: string,
  reviewerId: string,
  input: ReviewLeaveInput
) {
  const leave = await prisma.leaveRequest.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!leave) {
    throw new AppError('Leave request not found', 404, 'NOT_FOUND');
  }
  if (leave.status !== 'PENDING') {
    throw new AppError('Leave request has already been processed', 400, 'ALREADY_PROCESSED');
  }

  const updated = await prisma.leaveRequest.update({
    where: { id: leave.id },
    data: {
      status: input.status,
      reviewedById: reviewerId,
      reviewedAt: new Date(),
      reviewNote: input.reviewNote,
    },
  });

  void dispatchNotificationSafe({
    organizationId,
    userId: leave.userId,
    type: input.status === 'APPROVED' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
    title: `Leave Request ${input.status}`,
    body: `Your ${leave.leaveType} leave request has been ${input.status.toLowerCase()}.`,
    metadata: { leaveRequestId: leave.id },
  });

  return updated;
}

export async function cancelLeaveRequest(
  organizationId: string,
  id: string,
  userId: string
) {
  const leave = await prisma.leaveRequest.findFirst({
    where: { id, organizationId, userId, deletedAt: null },
  });
  if (!leave) {
    throw new AppError('Leave request not found', 404, 'NOT_FOUND');
  }
  if (leave.status !== 'PENDING') {
    throw new AppError('Only pending leave requests can be cancelled', 400, 'CANNOT_CANCEL');
  }

  return prisma.leaveRequest.update({
    where: { id: leave.id },
    data: { status: 'CANCELLED' },
  });
}
