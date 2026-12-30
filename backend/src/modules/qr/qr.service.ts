import { Prisma, SubjectType } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import { withTenantRls } from '../../utils/rls';
import { generateSecureToken } from '../../utils/security';
import {
  dispatchNotificationSafe,
  notifyStudentParentsSafe,
} from '../notifications/notification.service';
import {
  evaluateCheckOutMetrics,
  getLocalTimeParts,
  parseOrgBusinessRules,
} from '../attendance/attendance.processor';
import type {
  CreateChallengeInput,
  CreateQrCodeInput,
  ListQrCodesQuery,
  UpdateQrCodeInput,
  VerifyQrScanInput,
} from './qr.schema';

const ALLOWED_SORT_FIELDS = ['label', 'type', 'expiresAt', 'createdAt'] as const;

interface AuditMeta {
  actorUserId: string;
  ipAddress?: string;
  userAgent?: string;
}

function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function listQrCodes(organizationId: string, query: ListQrCodesQuery) {
  const { page, limit, sortBy, sortOrder, search, type, locationId, isActive } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.QrCodeWhereInput = {
    organizationId,
    deletedAt: null,
    ...(type ? { type } : {}),
    ...(locationId ? { locationId } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search ? { label: { contains: search, mode: 'insensitive' } } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.qrCode.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        location: { select: { id: true, name: true, code: true, radiusMeters: true } },
        schedule: { select: { id: true, name: true } },
      },
    }),
    prisma.qrCode.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function createQrCode(
  organizationId: string,
  input: CreateQrCodeInput,
  meta: AuditMeta
) {
  return withTenantRls(organizationId, async (tx) => {
    const qr = await tx.qrCode.create({
      data: {
        organizationId,
        label: input.label,
        type: input.type,
        locationId: input.locationId,
        scheduleId: input.scheduleId,
        expiresAt: input.expiresAt,
        token: generateSecureToken(24),
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'QR_CREATED',
        entityType: 'QrCode',
        entityId: qr.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { label: qr.label, type: qr.type, locationId: qr.locationId },
      },
    });

    return qr;
  });
}

export async function updateQrCode(
  organizationId: string,
  id: string,
  input: UpdateQrCodeInput
) {
  const existing = await prisma.qrCode.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) {
    throw new AppError('QR code not found', 404, 'NOT_FOUND');
  }
  return prisma.qrCode.update({
    where: { id },
    data: input,
  });
}

export async function revokeQrCode(
  organizationId: string,
  id: string,
  meta: AuditMeta
) {
  return withTenantRls(organizationId, async (tx) => {
    const existing = await tx.qrCode.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!existing) {
      throw new AppError('QR code not found', 404, 'NOT_FOUND');
    }

    const updated = await tx.qrCode.update({
      where: { id },
      data: { isActive: false },
    });

    await tx.qrChallenge.updateMany({
      where: { qrCodeId: id, organizationId, status: 'PENDING' },
      data: { status: 'REVOKED' },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'QR_REVOKED',
        entityType: 'QrCode',
        entityId: id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    });

    return updated;
  });
}

export async function regenerateQrCode(
  organizationId: string,
  id: string,
  meta: AuditMeta
) {
  return withTenantRls(organizationId, async (tx) => {
    const existing = await tx.qrCode.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!existing) {
      throw new AppError('QR code not found', 404, 'NOT_FOUND');
    }

    await tx.qrChallenge.updateMany({
      where: { qrCodeId: id, organizationId, status: 'PENDING' },
      data: { status: 'REVOKED' },
    });

    const updated = await tx.qrCode.update({
      where: { id },
      data: {
        token: generateSecureToken(24),
        isActive: true,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'QR_REGENERATED',
        entityType: 'QrCode',
        entityId: id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    });

    return updated;
  });
}

export async function deleteQrCode(organizationId: string, id: string) {
  const existing = await prisma.qrCode.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) {
    throw new AppError('QR code not found', 404, 'NOT_FOUND');
  }
  return prisma.qrCode.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}

export async function issueQrChallenge(
  organizationId: string,
  input: CreateChallengeInput
) {
  const now = new Date();
  const qrCode = await prisma.qrCode.findFirst({
    where: {
      id: input.qrCodeId,
      organizationId,
      isActive: true,
      deletedAt: null,
    },
  });
  if (!qrCode) {
    throw new AppError('Active QR code not found or revoked', 404, 'QR_NOT_FOUND');
  }
  if (qrCode.expiresAt && qrCode.expiresAt < now) {
    throw new AppError('QR code has expired', 400, 'QR_EXPIRED');
  }

  const expiresAt = new Date(now.getTime() + input.ttlSeconds * 1000);

  return prisma.qrChallenge.create({
    data: {
      organizationId,
      qrCodeId: qrCode.id,
      challengeToken: generateSecureToken(24),
      nonce: generateSecureToken(16),
      expiresAt,
    },
  });
}

export async function verifyQrAndCheckIn(
  organizationId: string,
  userId: string,
  input: VerifyQrScanInput,
  meta: AuditMeta
) {
  const now = new Date();

  const record = await withTenantRls(organizationId, async (tx) => {
    let qrCode:
      | (Prisma.QrCodeGetPayload<{ include: { location: true } }>)
      | null = null;
    let scanMode: 'DYNAMIC' | 'STATIC' = 'STATIC';

    // 1. Check if token is a dynamic challenge token
    const challenge = await tx.qrChallenge.findFirst({
      where: {
        challengeToken: input.token,
        organizationId,
      },
      include: {
        qrCode: { include: { location: true } },
      },
    });

    if (challenge) {
      scanMode = 'DYNAMIC';
      if (!challenge.qrCode.isActive || challenge.qrCode.deletedAt) {
        throw new AppError('This QR code has been revoked', 400, 'QR_REVOKED');
      }
      if (challenge.qrCode.expiresAt && challenge.qrCode.expiresAt < now) {
        throw new AppError('This QR code has expired', 400, 'QR_EXPIRED');
      }
      if (challenge.expiresAt < now) {
        await tx.qrChallenge.updateMany({
          where: { id: challenge.id, status: 'PENDING' },
          data: { status: 'EXPIRED' },
        });
        throw new AppError('Dynamic QR challenge has expired', 400, 'QR_EXPIRED');
      }

      // Atomic one-time consumption to prevent replay attacks
      const consumed = await tx.qrChallenge.updateMany({
        where: {
          id: challenge.id,
          organizationId,
          status: 'PENDING',
          expiresAt: { gt: now },
        },
        data: {
          status: 'VERIFIED',
          verifiedAt: now,
        },
      });

      if (consumed.count !== 1) {
        throw new AppError(
          'This dynamic QR challenge has already been used or revoked',
          400,
          'QR_REPLAY_OR_USED'
        );
      }

      qrCode = challenge.qrCode;
    } else {
      // 2. Otherwise validate as a static QR credential
      const staticQr = await tx.qrCode.findFirst({
        where: {
          token: input.token,
          organizationId,
          deletedAt: null,
        },
        include: { location: true },
      });

      if (!staticQr) {
        throw new AppError('Invalid QR code for this organization', 404, 'INVALID_QR');
      }
      if (!staticQr.isActive) {
        throw new AppError('This QR code has been revoked', 400, 'QR_REVOKED');
      }
      if (staticQr.expiresAt && staticQr.expiresAt < now) {
        throw new AppError('This QR code has expired', 400, 'QR_EXPIRED');
      }
      if (staticQr.type === 'DYNAMIC_SESSION') {
        throw new AppError(
          'Dynamic QR sessions require scanning a live rotating challenge',
          400,
          'INVALID_QR'
        );
      }

      qrCode = staticQr;
    }

    // 3. Optional Geofence Check (not proof of identity)
    if (
      qrCode.location?.latitude !== null &&
      qrCode.location?.latitude !== undefined &&
      qrCode.location?.longitude !== null &&
      qrCode.location?.longitude !== undefined &&
      input.latitude !== undefined &&
      input.longitude !== undefined
    ) {
      const distance = calculateDistanceMeters(
        Number(qrCode.location.latitude),
        Number(qrCode.location.longitude),
        input.latitude,
        input.longitude
      );
      if (distance > qrCode.location.radiusMeters) {
        throw new AppError(
          `Outside allowed check-in radius (${Math.round(distance)}m > ${qrCode.location.radiusMeters}m)`,
          403,
          'OUTSIDE_GEOFENCE'
        );
      }
    }

    // 4. Require active organization membership & active Employee/Student profile (no fallback)
    const [membership, employee, student, org] = await Promise.all([
      tx.membership.findFirst({
        where: { organizationId, userId, status: 'ACTIVE', deletedAt: null },
        select: { id: true },
      }),
      tx.employee.findFirst({
        where: { organizationId, userId, deletedAt: null, isActive: true },
        select: { id: true },
      }),
      tx.student.findFirst({
        where: { organizationId, userId, deletedAt: null, isActive: true },
        select: { id: true },
      }),
      tx.organization.findFirst({
        where: { id: organizationId, deletedAt: null },
        select: { timezone: true, settings: true },
      }),
    ]);

    if (!membership) {
      throw new AppError(
        'Your organization membership is not active or is pending approval.',
        403,
        'MEMBERSHIP_INACTIVE'
      );
    }

    const orgSettings = (org?.settings as Record<string, unknown> | null) ?? {};
    if (orgSettings.qrFaceRequired === true) {
      throw new AppError(
        'This organization requires QR + Face verification for attendance.',
        403,
        'FACE_VERIFICATION_REQUIRED'
      );
    }

    if (!employee && !student) {
      throw new AppError(
        'An approved, active employee or student profile is required to scan QR attendance.',
        403,
        'PROFILE_REQUIRED'
      );
    }

    let resolvedSubjectType: SubjectType;
    if (input.subjectType === 'EMPLOYEE' && employee) {
      resolvedSubjectType = 'EMPLOYEE';
    } else if (input.subjectType === 'STUDENT' && student) {
      resolvedSubjectType = 'STUDENT';
    } else if (employee && !student) {
      resolvedSubjectType = 'EMPLOYEE';
    } else if (student && !employee) {
      resolvedSubjectType = 'STUDENT';
    } else {
      resolvedSubjectType = input.subjectType ?? 'EMPLOYEE';
    }

    // 5. Organization-timezone date & check-in/check-out + duplicate prevention
    const rules = parseOrgBusinessRules(org?.settings, org?.timezone ?? 'UTC');
    const { utcDateOnly: attendanceDate } = getLocalTimeParts(now, rules.timezone);
    const sessionKey = qrCode.scheduleId ?? 'DEFAULT';

    const existing = await tx.attendanceRecord.findUnique({
      where: {
        organizationId_userId_attendanceDate_sessionKey: {
          organizationId,
          userId,
          attendanceDate,
          sessionKey,
        },
      },
    });

    if (existing) {
      if (qrCode.type === 'CHECK_IN_OUT' && existing.checkInAt && !existing.checkOutAt) {
        const metrics = evaluateCheckOutMetrics({
          checkInAt: existing.checkInAt,
          checkOutAt: now,
          breakMinutes: rules.defaultBreakMinutes,
          halfDayThresholdMinutes: rules.halfDayThresholdMinutes,
          standardWorkMinutes: rules.standardWorkMinutes,
          currentStatus: existing.status,
        });

        const checkedOutRecord = await tx.attendanceRecord.update({
          where: { id: existing.id },
          data: {
            checkOutAt: now,
            breakMinutes: rules.defaultBreakMinutes,
            workedMinutes: metrics.workedMinutes,
            overtimeMinutes: metrics.overtimeMinutes,
            status: metrics.status,
            isMissingCheckOut: false,
          },
          include: {
            location: { select: { id: true, name: true, code: true } },
          },
        });

        await tx.auditLog.create({
          data: {
            organizationId,
            actorUserId: userId,
            action: 'QR_CHECK_OUT',
            entityType: 'AttendanceRecord',
            entityId: checkedOutRecord.id,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            payload: {
              qrCodeId: qrCode.id,
              scanMode,
              workedMinutes: metrics.workedMinutes,
              overtimeMinutes: metrics.overtimeMinutes,
            },
          },
        });

        return checkedOutRecord;
      }

      if (existing.checkOutAt) {
        throw new AppError(
          "Today's attendance is already completed (checked in and checked out).",
          409,
          'ALREADY_CHECKED_OUT'
        );
      }

      throw new AppError(
        'Attendance has already been recorded for this session today',
        409,
        'DUPLICATE_ATTENDANCE'
      );
    }

    const record = await tx.attendanceRecord.create({
      data: {
        organizationId,
        userId,
        subjectType: resolvedSubjectType,
        locationId: qrCode.locationId,
        scheduleId: qrCode.scheduleId,
        qrCodeId: qrCode.id,
        attendanceDate,
        sessionKey,
        checkInAt: now,
        status: 'PRESENT',
        source: 'QR_SCAN',
      },
      include: {
        location: { select: { id: true, name: true, code: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: userId,
        action: 'QR_CHECK_IN',
        entityType: 'AttendanceRecord',
        entityId: record.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: {
          qrCodeId: qrCode.id,
          scanMode,
          locationId: qrCode.locationId,
        },
      },
    });

    return record;
  });

  // Non-blocking notifications after transaction commits
  const dateStr = record.attendanceDate.toISOString().slice(0, 10);
  void dispatchNotificationSafe({
    organizationId,
    userId,
    type: 'ATTENDANCE_SUCCESS',
    title: 'Attendance Recorded',
    body: `Your QR check-in was recorded on ${dateStr}.`,
    metadata: { attendanceRecordId: record.id },
  });
  if (record.subjectType === 'STUDENT') {
    void notifyStudentParentsSafe({
      organizationId,
      studentUserId: userId,
      status: record.status,
      attendanceDate: dateStr,
    });
  }

  return record;
}
