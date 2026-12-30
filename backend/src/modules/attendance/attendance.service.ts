import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import { withTenantRls } from '../../utils/rls';
import {
  dispatchNotificationSafe,
  notifyStudentParentsSafe,
} from '../notifications/notification.service';
import {
  evaluateCheckInStatus,
  evaluateCheckOutMetrics,
  getLocalTimeParts,
  parseOrgBusinessRules,
} from './attendance.processor';
import type {
  BulkSessionAttendanceInput,
  CheckInInput,
  CheckOutInput,
  CreateAttendanceInput,
  CreateCorrectionInput,
  ListAttendanceQuery,
  ReviewCorrectionInput,
  UpdateAttendanceStatusInput,
} from './attendance.schema';

const ALLOWED_SORT_FIELDS = ['attendanceDate', 'checkInAt', 'status', 'createdAt'] as const;

interface AuditMeta {
  actorUserId: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function listAttendanceRecords(
  organizationId: string,
  query: ListAttendanceQuery
) {
  const {
    page,
    limit,
    sortBy,
    sortOrder,
    userId,
    locationId,
    classId,
    batchId,
    scheduleId,
    shiftId,
    status,
    subjectType,
    isMissingCheckOut,
    fromDate,
    toDate,
  } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.AttendanceRecordWhereInput = {
    organizationId,
    ...(userId ? { userId } : {}),
    ...(locationId ? { locationId } : {}),
    ...(classId ? { classId } : {}),
    ...(batchId ? { batchId } : {}),
    ...(scheduleId ? { scheduleId } : {}),
    ...(shiftId ? { shiftId } : {}),
    ...(status ? { status } : {}),
    ...(subjectType ? { subjectType } : {}),
    ...(isMissingCheckOut !== undefined ? { isMissingCheckOut } : {}),
    ...(fromDate || toDate
      ? {
          attendanceDate: {
            ...(fromDate ? { gte: fromDate } : {}),
            ...(toDate ? { lte: toDate } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.attendanceRecord.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS, 'attendanceDate'),
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        location: { select: { id: true, name: true, code: true } },
        shift: { select: { id: true, name: true, startTime: true, endTime: true } },
        class: { select: { id: true, name: true, code: true } },
        batch: { select: { id: true, name: true, code: true } },
        schedule: { select: { id: true, name: true } },
      },
    }),
    prisma.attendanceRecord.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getTodayAttendanceStatus(
  organizationId: string,
  userId: string
) {
  const org = await prisma.organization.findFirst({
    where: { id: organizationId, deletedAt: null },
    select: { timezone: true, settings: true },
  });
  const rules = parseOrgBusinessRules(org?.settings, org?.timezone ?? 'UTC');
  const { utcDateOnly } = getLocalTimeParts(new Date(), rules.timezone);

  const record = await prisma.attendanceRecord.findFirst({
    where: {
      organizationId,
      userId,
      attendanceDate: utcDateOnly,
    },
    orderBy: { createdAt: 'desc' },
    include: {
      location: { select: { id: true, name: true, code: true } },
      shift: { select: { id: true, name: true, startTime: true, endTime: true } },
    },
  });

  const state: 'NONE' | 'CHECKED_IN' | 'CHECKED_OUT' = !record
    ? 'NONE'
    : record.checkOutAt
      ? 'CHECKED_OUT'
      : 'CHECKED_IN';

  return {
    state,
    attendanceDate: utcDateOnly.toISOString().slice(0, 10),
    record,
    policy: {
      timezone: rules.timezone,
      requireCheckOut: rules.requireCheckOut,
      allowMultipleShifts: rules.allowMultipleShifts,
      defaultBreakMinutes: rules.defaultBreakMinutes,
    },
  };
}

export async function recordAttendance(
  organizationId: string,
  input: CreateAttendanceInput,
  meta: AuditMeta
) {
  return withTenantRls(organizationId, async (tx) => {
    const org = await tx.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
      select: { timezone: true, settings: true },
    });
    const rules = parseOrgBusinessRules(org?.settings, org?.timezone ?? 'UTC');

    const sessionKey = input.scheduleId ?? input.shiftId ?? input.sessionKey;

    const existing = await tx.attendanceRecord.findUnique({
      where: {
        organizationId_userId_attendanceDate_sessionKey: {
          organizationId,
          userId: input.userId,
          attendanceDate: input.attendanceDate,
          sessionKey,
        },
      },
    });

    if (existing) {
      throw new AppError(
        'Attendance record already exists for this user, date, and session',
        409,
        'DUPLICATE_ATTENDANCE'
      );
    }

    const checkInAt = input.checkInAt ?? new Date();
    let workedMinutes = 0;
    let overtimeMinutes = 0;
    let computedStatus = input.status;

    if (input.checkOutAt) {
      const metrics = evaluateCheckOutMetrics({
        checkInAt,
        checkOutAt: input.checkOutAt,
        breakMinutes: input.breakMinutes,
        halfDayThresholdMinutes: rules.halfDayThresholdMinutes,
        standardWorkMinutes: rules.standardWorkMinutes,
        currentStatus: input.status,
      });
      workedMinutes = metrics.workedMinutes;
      overtimeMinutes = metrics.overtimeMinutes;
      computedStatus = metrics.status;
    }

    const record = await tx.attendanceRecord.create({
      data: {
        organizationId,
        userId: input.userId,
        subjectType: input.subjectType,
        attendanceDate: input.attendanceDate,
        sessionKey,
        locationId: input.locationId,
        shiftId: input.shiftId,
        scheduleId: input.scheduleId,
        classId: input.classId,
        batchId: input.batchId,
        status: computedStatus,
        source: input.source,
        checkInAt,
        checkOutAt: input.checkOutAt,
        breakMinutes: input.breakMinutes,
        workedMinutes,
        overtimeMinutes,
        notes: input.notes,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'ATTENDANCE_MANUAL_CREATED',
        entityType: 'AttendanceRecord',
        entityId: record.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { targetUserId: input.userId, status: record.status },
      },
    });

    return record;
  });
}

export async function officeCheckIn(
  organizationId: string,
  userId: string,
  input: CheckInInput,
  meta: AuditMeta
) {
  const now = new Date();

  const record = await withTenantRls(organizationId, async (tx) => {
    const org = await tx.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
      select: { timezone: true, settings: true },
    });
    const rules = parseOrgBusinessRules(org?.settings, org?.timezone ?? 'UTC');
    const { dayOfWeek, utcDateOnly } = getLocalTimeParts(now, rules.timezone);

    // Check Holiday / Weekly Off / Approved Leave
    const [holiday, approvedLeave, employee] = await Promise.all([
      tx.holiday.findFirst({
        where: { organizationId, date: utcDateOnly, deletedAt: null },
      }),
      tx.leaveRequest.findFirst({
        where: {
          organizationId,
          userId,
          status: 'APPROVED',
          deletedAt: null,
          startDate: { lte: utcDateOnly },
          endDate: { gte: utcDateOnly },
        },
      }),
      tx.employee.findFirst({
        where: { organizationId, userId, deletedAt: null },
        include: { shift: true },
      }),
    ]);

    const shiftId = input.shiftId ?? employee?.shiftId ?? undefined;
    const shift = shiftId
      ? await tx.shift.findFirst({ where: { id: shiftId, organizationId, deletedAt: null } })
      : null;

    const sessionKey = rules.allowMultipleShifts && shiftId ? shiftId : 'DEFAULT';

    const existing = await tx.attendanceRecord.findUnique({
      where: {
        organizationId_userId_attendanceDate_sessionKey: {
          organizationId,
          userId,
          attendanceDate: utcDateOnly,
          sessionKey,
        },
      },
    });

    if (existing) {
      throw new AppError(
        'Check-in already recorded for this shift today',
        409,
        'DUPLICATE_ATTENDANCE'
      );
    }

    const grace = shift?.graceMinutes ?? rules.graceMinutes;
    const { status: evalStatus, lateMinutes } = evaluateCheckInStatus({
      checkInAt: now,
      shiftStartTime: shift?.startTime,
      graceMinutes: grace,
      timezone: rules.timezone,
    });

    const isWeeklyOff = !rules.workingDays.includes(dayOfWeek);
    const finalStatus = approvedLeave ? 'EXCUSED' : evalStatus;

    const record = await tx.attendanceRecord.create({
      data: {
        organizationId,
        userId,
        subjectType: 'EMPLOYEE',
        attendanceDate: utcDateOnly,
        sessionKey,
        shiftId: shift?.id,
        locationId: input.locationId,
        checkInAt: now,
        lateMinutes,
        status: finalStatus,
        source: 'MANUAL',
        notes: input.notes,
        metadata: {
          isHoliday: Boolean(holiday),
          isWeeklyOff,
          hasApprovedLeave: Boolean(approvedLeave),
        },
      },
      include: {
        shift: { select: { id: true, name: true, startTime: true, endTime: true } },
        location: { select: { id: true, name: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: userId,
        action: 'OFFICE_CHECK_IN',
        entityType: 'AttendanceRecord',
        entityId: record.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { shiftId: shift?.id, lateMinutes, status: finalStatus },
      },
    });

    return record;
  });

  const dateStr = record.attendanceDate.toISOString().slice(0, 10);
  void dispatchNotificationSafe({
    organizationId,
    userId,
    type: record.status === 'LATE' ? 'LATE_ARRIVAL' : 'ATTENDANCE_SUCCESS',
    title: record.status === 'LATE' ? 'Late Arrival Recorded' : 'Check-In Recorded',
    body: `Checked in on ${dateStr} with status ${record.status}.`,
    metadata: { attendanceRecordId: record.id },
  });

  return record;
}

export async function officeCheckOut(
  organizationId: string,
  userId: string,
  input: CheckOutInput,
  meta: AuditMeta
) {
  const now = new Date();

  return withTenantRls(organizationId, async (tx) => {
    const org = await tx.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
      select: { timezone: true, settings: true },
    });
    const rules = parseOrgBusinessRules(org?.settings, org?.timezone ?? 'UTC');
    const { utcDateOnly } = getLocalTimeParts(now, rules.timezone);

    const record = input.attendanceRecordId
      ? await tx.attendanceRecord.findFirst({
          where: { id: input.attendanceRecordId, organizationId, userId },
        })
      : await tx.attendanceRecord.findFirst({
          where: {
            organizationId,
            userId,
            attendanceDate: utcDateOnly,
            checkOutAt: null,
            ...(input.shiftId ? { shiftId: input.shiftId } : {}),
          },
          orderBy: { checkInAt: 'desc' },
        });

    if (!record || !record.checkInAt) {
      throw new AppError('No open check-in record found to check out', 404, 'NO_OPEN_CHECKIN');
    }

    if (record.checkOutAt) {
      throw new AppError('Check-out has already been recorded', 409, 'ALREADY_CHECKED_OUT');
    }

    const breakMinutes = input.breakMinutes ?? rules.defaultBreakMinutes;
    const metrics = evaluateCheckOutMetrics({
      checkInAt: record.checkInAt,
      checkOutAt: now,
      breakMinutes,
      halfDayThresholdMinutes: rules.halfDayThresholdMinutes,
      standardWorkMinutes: rules.standardWorkMinutes,
      currentStatus: record.status,
    });

    const updated = await tx.attendanceRecord.update({
      where: { id: record.id },
      data: {
        checkOutAt: now,
        breakMinutes,
        workedMinutes: metrics.workedMinutes,
        overtimeMinutes: metrics.overtimeMinutes,
        status: metrics.status,
        isMissingCheckOut: false,
        ...(input.notes ? { notes: input.notes } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: userId,
        action: 'OFFICE_CHECK_OUT',
        entityType: 'AttendanceRecord',
        entityId: updated.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: {
          workedMinutes: metrics.workedMinutes,
          overtimeMinutes: metrics.overtimeMinutes,
          breakMinutes,
          status: metrics.status,
        },
      },
    });

    return updated;
  });
}

export async function flagMissingCheckOuts(organizationId: string, meta: AuditMeta) {
  return withTenantRls(organizationId, async (tx) => {
    const org = await tx.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
      select: { timezone: true },
    });
    const { utcDateOnly } = getLocalTimeParts(new Date(), org?.timezone ?? 'UTC');

    const result = await tx.attendanceRecord.updateMany({
      where: {
        organizationId,
        attendanceDate: { lt: utcDateOnly },
        checkInAt: { not: null },
        checkOutAt: null,
        isMissingCheckOut: false,
      },
      data: { isMissingCheckOut: true },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'FLAG_MISSING_CHECKOUTS',
        entityType: 'AttendanceRecord',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { flaggedCount: result.count },
      },
    });

    return { flaggedCount: result.count };
  });
}

export async function recordBulkSessionAttendance(
  organizationId: string,
  input: BulkSessionAttendanceInput,
  meta: AuditMeta
) {
  const sessionKey =
    input.scheduleId ?? input.batchId ?? input.classId ?? 'DEFAULT';
  const now = new Date();

  const result = await withTenantRls(organizationId, async (tx) => {
    const createdOrUpdated = [];

    for (const entry of input.entries) {
      const record = await tx.attendanceRecord.upsert({
        where: {
          organizationId_userId_attendanceDate_sessionKey: {
            organizationId,
            userId: entry.userId,
            attendanceDate: input.attendanceDate,
            sessionKey,
          },
        },
        update: {
          status: entry.status,
          notes: entry.notes,
        },
        create: {
          organizationId,
          userId: entry.userId,
          subjectType: input.subjectType,
          attendanceDate: input.attendanceDate,
          sessionKey,
          scheduleId: input.scheduleId,
          classId: input.classId,
          batchId: input.batchId,
          status: entry.status,
          source: 'MANUAL',
          checkInAt: entry.status === 'ABSENT' ? null : now,
          notes: entry.notes,
        },
      });
      createdOrUpdated.push(record);
    }

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'BULK_SESSION_ATTENDANCE',
        entityType: 'AttendanceRecord',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: {
          sessionKey,
          classId: input.classId,
          batchId: input.batchId,
          scheduleId: input.scheduleId,
          count: createdOrUpdated.length,
        },
      },
    });

    return { processedCount: createdOrUpdated.length, records: createdOrUpdated };
  });

  const dateStr = input.attendanceDate.toISOString().slice(0, 10);
  for (const entry of input.entries) {
    if (entry.status === 'ABSENT' || entry.status === 'LATE') {
      void dispatchNotificationSafe({
        organizationId,
        userId: entry.userId,
        type: entry.status === 'ABSENT' ? 'ABSENCE' : 'LATE_ARRIVAL',
        title: entry.status === 'ABSENT' ? 'Absence Recorded' : 'Late Arrival Recorded',
        body: `You were marked ${entry.status} on ${dateStr}.`,
      });
      if (input.subjectType === 'STUDENT') {
        void notifyStudentParentsSafe({
          organizationId,
          studentUserId: entry.userId,
          status: entry.status,
          attendanceDate: dateStr,
        });
      }
    }
  }

  return result;
}

export async function updateAttendanceStatus(
  organizationId: string,
  id: string,
  input: UpdateAttendanceStatusInput,
  meta: AuditMeta
) {
  return withTenantRls(organizationId, async (tx) => {
    const existing = await tx.attendanceRecord.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      throw new AppError('Attendance record not found', 404, 'NOT_FOUND');
    }

    const updated = await tx.attendanceRecord.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'ATTENDANCE_STATUS_UPDATED',
        entityType: 'AttendanceRecord',
        entityId: id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { previousStatus: existing.status, newStatus: input.status },
      },
    });

    return updated;
  });
}

export async function createAttendanceCorrection(
  organizationId: string,
  requestedById: string,
  input: CreateCorrectionInput
) {
  const record = await prisma.attendanceRecord.findFirst({
    where: { id: input.attendanceRecordId, organizationId },
  });
  if (!record) {
    throw new AppError('Attendance record not found', 404, 'NOT_FOUND');
  }

  return prisma.attendanceCorrection.create({
    data: {
      organizationId,
      attendanceRecordId: record.id,
      requestedById,
      requestedCheckIn: input.requestedCheckIn,
      requestedCheckOut: input.requestedCheckOut,
      requestedStatus: input.requestedStatus,
      reason: input.reason,
    },
  });
}

export async function listAttendanceCorrections(
  organizationId: string,
  page = 1,
  limit = 20,
  status?: 'PENDING' | 'APPROVED' | 'REJECTED'
) {
  const { skip, take } = getPaginationArgs(page, limit);
  const where: Prisma.AttendanceCorrectionWhereInput = {
    organizationId,
    ...(status ? { status } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.attendanceCorrection.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        attendanceRecord: {
          select: { id: true, attendanceDate: true, status: true, checkInAt: true, checkOutAt: true },
        },
        requestedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        reviewedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.attendanceCorrection.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function reviewAttendanceCorrection(
  organizationId: string,
  correctionId: string,
  reviewerId: string,
  input: ReviewCorrectionInput
) {
  const correction = await prisma.attendanceCorrection.findFirst({
    where: { id: correctionId, organizationId },
  });
  if (!correction) {
    throw new AppError('Correction request not found', 404, 'NOT_FOUND');
  }
  if (correction.status !== 'PENDING') {
    throw new AppError('Correction request has already been reviewed', 400, 'ALREADY_REVIEWED');
  }

  return withTenantRls(organizationId, async (tx) => {
    const updated = await tx.attendanceCorrection.update({
      where: { id: correction.id },
      data: {
        status: input.status,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
        reviewNote: input.reviewNote,
      },
    });

    if (input.status === 'APPROVED') {
      await tx.attendanceRecord.update({
        where: { id: correction.attendanceRecordId },
        data: {
          ...(correction.requestedCheckIn ? { checkInAt: correction.requestedCheckIn } : {}),
          ...(correction.requestedCheckOut ? { checkOutAt: correction.requestedCheckOut } : {}),
          ...(correction.requestedStatus ? { status: correction.requestedStatus } : {}),
          source: 'CORRECTION',
        },
      });
    }

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: reviewerId,
        action: `CORRECTION_${input.status}`,
        entityType: 'AttendanceCorrection',
        entityId: correction.id,
        payload: { attendanceRecordId: correction.attendanceRecordId, reviewNote: input.reviewNote },
      },
    });

    return updated;
  });
}

export async function listAttendanceAuditLogs(
  organizationId: string,
  page = 1,
  limit = 20
) {
  const { skip, take } = getPaginationArgs(page, limit);
  const where: Prisma.AuditLogWhereInput = {
    organizationId,
    entityType: { in: ['AttendanceRecord', 'AttendanceCorrection'] },
  };

  const [items, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        actorUser: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}
