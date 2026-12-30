import crypto from 'crypto';
import { Prisma, SubjectType } from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta, getPaginationArgs } from '../../utils/pagination';
import { withTenantRls } from '../../utils/rls';
import { generateSecureToken } from '../../utils/security';
import {
  evaluateCheckOutMetrics,
  getLocalTimeParts,
  parseOrgBusinessRules,
} from '../attendance/attendance.processor';
import {
  dispatchNotificationSafe,
  notifyStudentParentsSafe,
} from '../notifications/notification.service';
import { decryptBiometricTemplate, encryptBiometricTemplate } from './face.crypto';
import {
  faceRecognitionProvider,
  livenessDetectionProvider,
} from './providers/face.providers';
import type {
  CompleteEnrollmentInput,
  CreateFaceSessionInput,
  ListEnrollmentsQuery,
  ListFaceHistoryQuery,
  RevokeEnrollmentInput,
  StartEnrollmentInput,
  ValidateQrForFaceInput,
  VerifyFaceAttendanceInput,
} from './face.schema';

interface AuditMeta {
  actorUserId: string;
  ipAddress?: string;
  userAgent?: string;
}

const LIVENESS_ACTIONS = [
  'CENTER_AND_BLINK',
  'SLIGHT_HEAD_TURN_LEFT',
  'SLIGHT_HEAD_TURN_RIGHT',
] as const;

const SESSION_TTL_MS = 90 * 1000; // 90 seconds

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

export async function getEnrollmentStatus(organizationId: string, userId: string) {
  const [enrollment, latestConsent, org] = await Promise.all([
    prisma.faceEnrollment.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
      select: {
        id: true,
        status: true,
        modelVersion: true,
        encryptionKeyVersion: true,
        consentVersion: true,
        consentedAt: true,
        enrolledAt: true,
        revokedAt: true,
        expiresAt: true,
        updatedAt: true,
      },
    }),
    prisma.faceConsent.findFirst({
      where: { organizationId, userId, withdrawnAt: null, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        consentVersion: true,
        isMinor: true,
        guardianName: true,
        consentedAt: true,
      },
    }),
    prisma.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
      select: { type: true, settings: true },
    }),
  ]);

  const settings = (org?.settings as Record<string, unknown> | null) ?? {};

  return {
    status: enrollment?.status ?? 'NOT_ENROLLED',
    enrollment,
    activeConsent: latestConsent,
    qrFaceRequired: Boolean(settings.qrFaceRequired),
    requiresGuardianConsentForMinors:
      org?.type === 'SCHOOL' || org?.type === 'COACHING',
  };
}

export async function startEnrollment(
  organizationId: string,
  userId: string,
  input: StartEnrollmentInput,
  meta: AuditMeta
) {
  const org = await prisma.organization.findFirst({
    where: { id: organizationId, deletedAt: null },
    select: { id: true, type: true },
  });
  if (!org) {
    throw new AppError('Organization not found', 404, 'ORG_NOT_FOUND');
  }

  if (input.isMinor && (!input.guardianName || !input.guardianEmail)) {
    throw new AppError(
      'Parent or guardian name and email are required for minor biometric consent.',
      400,
      'GUARDIAN_CONSENT_REQUIRED'
    );
  }

  const now = new Date();

  return withTenantRls(organizationId, async (tx) => {
    const consent = await tx.faceConsent.create({
      data: {
        organizationId,
        userId,
        consentVersion: input.consentVersion,
        isMinor: input.isMinor,
        guardianName: input.guardianName,
        guardianEmail: input.guardianEmail,
        consentedAt: now,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      select: {
        id: true,
        consentVersion: true,
        isMinor: true,
        guardianName: true,
        consentedAt: true,
      },
    });

    const enrollment = await tx.faceEnrollment.upsert({
      where: { organizationId_userId: { organizationId, userId } },
      update: {
        status: 'ENROLLMENT_PENDING',
        consentVersion: input.consentVersion,
        consentedAt: now,
        revokedAt: null,
      },
      create: {
        organizationId,
        userId,
        status: 'ENROLLMENT_PENDING',
        consentVersion: input.consentVersion,
        consentedAt: now,
        modelVersion: env.FACE_MODEL_VERSION,
        encryptionKeyVersion: env.FACE_ENCRYPTION_KEY_VERSION,
      },
      select: {
        id: true,
        status: true,
        consentVersion: true,
        consentedAt: true,
        modelVersion: true,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'FACE_ENROLLMENT_CONSENT_RECORDED',
        entityType: 'FaceConsent',
        entityId: consent.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { consentVersion: input.consentVersion, isMinor: input.isMinor },
      },
    });

    return { consent, enrollment };
  });
}

export async function completeEnrollment(
  organizationId: string,
  userId: string,
  input: CompleteEnrollmentInput,
  meta: AuditMeta
) {
  const activeConsent = await prisma.faceConsent.findFirst({
    where: { organizationId, userId, withdrawnAt: null, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!activeConsent) {
    throw new AppError(
      'Active biometric consent is required before completing face enrollment.',
      403,
      'CONSENT_REQUIRED'
    );
  }

  // Extract real biometric embedding from configured internal inference service
  const embeddingResult = await faceRecognitionProvider.extractEmbedding(
    input.samplesBase64
  );

  const encrypted = encryptBiometricTemplate(embeddingResult.embedding);
  const now = new Date();

  return withTenantRls(organizationId, async (tx) => {
    const enrollment = await tx.faceEnrollment.upsert({
      where: { organizationId_userId: { organizationId, userId } },
      update: {
        encryptedTemplate: encrypted.encryptedTemplate,
        encryptionIv: encrypted.encryptionIv,
        encryptionAuthTag: encrypted.encryptionAuthTag,
        encryptionKeyVersion: encrypted.encryptionKeyVersion,
        modelVersion: embeddingResult.modelVersion,
        status: 'ACTIVE',
        enrolledAt: now,
        revokedAt: null,
      },
      create: {
        organizationId,
        userId,
        encryptedTemplate: encrypted.encryptedTemplate,
        encryptionIv: encrypted.encryptionIv,
        encryptionAuthTag: encrypted.encryptionAuthTag,
        encryptionKeyVersion: encrypted.encryptionKeyVersion,
        modelVersion: embeddingResult.modelVersion,
        status: 'ACTIVE',
        consentVersion: activeConsent.consentVersion,
        consentedAt: activeConsent.consentedAt,
        enrolledAt: now,
      },
      select: {
        id: true,
        status: true,
        modelVersion: true,
        encryptionKeyVersion: true,
        enrolledAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'FACE_ENROLLMENT_COMPLETED',
        entityType: 'FaceEnrollment',
        entityId: enrollment.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { modelVersion: embeddingResult.modelVersion },
      },
    });

    return enrollment;
  });
}

export async function revokeEnrollment(
  organizationId: string,
  targetUserId: string,
  input: RevokeEnrollmentInput,
  meta: AuditMeta
) {
  const now = new Date();
  return withTenantRls(organizationId, async (tx) => {
    const existing = await tx.faceEnrollment.findUnique({
      where: { organizationId_userId: { organizationId, userId: targetUserId } },
    });

    if (!existing) {
      throw new AppError('Face enrollment not found', 404, 'ENROLLMENT_NOT_FOUND');
    }

    const updated = await tx.faceEnrollment.update({
      where: { id: existing.id },
      data: {
        status: 'REVOKED',
        encryptedTemplate: null,
        encryptionIv: null,
        encryptionAuthTag: null,
        revokedAt: now,
      },
      select: {
        id: true,
        userId: true,
        status: true,
        revokedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'FACE_ENROLLMENT_REVOKED',
        entityType: 'FaceEnrollment',
        entityId: updated.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { targetUserId, reason: input.reason },
      },
    });

    return updated;
  });
}

export async function withdrawConsentAndDeleteBiometrics(
  organizationId: string,
  userId: string,
  meta: AuditMeta
) {
  const now = new Date();
  return withTenantRls(organizationId, async (tx) => {
    await tx.faceConsent.updateMany({
      where: { organizationId, userId, withdrawnAt: null },
      data: {
        withdrawnAt: now,
        deletionRequestedAt: now,
        deletedAt: now,
      },
    });

    const enrollment = await tx.faceEnrollment.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
      select: { id: true },
    });

    if (enrollment) {
      await tx.faceEnrollment.update({
        where: { id: enrollment.id },
        data: {
          status: 'REVOKED',
          encryptedTemplate: null,
          encryptionIv: null,
          encryptionAuthTag: null,
          revokedAt: now,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'FACE_CONSENT_WITHDRAWN_AND_DELETED',
        entityType: 'FaceConsent',
        entityId: enrollment?.id ?? null,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { deletedAt: now.toISOString() },
      },
    });

    return { withdrawnAt: now, biometricTemplatesDeleted: true };
  });
}

async function createSessionInternal(
  organizationId: string,
  userId: string,
  qrCodeId: string,
  qrChallengeId?: string
) {
  const enrollment = await prisma.faceEnrollment.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    select: { id: true, status: true, expiresAt: true },
  });

  if (!enrollment || enrollment.status !== 'ACTIVE') {
    throw new AppError(
      'Active face enrollment is required before biometric verification.',
      403,
      'FACE_NOT_ENROLLED'
    );
  }

  if (enrollment.expiresAt && enrollment.expiresAt < new Date()) {
    throw new AppError(
      'Your face enrollment has expired. Please re-enroll.',
      403,
      'FACE_ENROLLMENT_EXPIRED'
    );
  }

  const nonce = generateSecureToken(24);
  const challengeNonce = generateSecureToken(12);
  const action =
    LIVENESS_ACTIONS[crypto.randomInt(0, LIVENESS_ACTIONS.length)];
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  const session = await prisma.faceVerificationSession.create({
    data: {
      organizationId,
      userId,
      qrCodeId,
      qrChallengeId: qrChallengeId ?? null,
      nonce,
      livenessChallenge: { action, nonce: challengeNonce },
      status: 'PENDING',
      expiresAt,
      maxAttempts: 3,
    },
    select: {
      id: true,
      nonce: true,
      livenessChallenge: true,
      expiresAt: true,
      maxAttempts: true,
    },
  });

  return session;
}

export async function validateQrAndCreateFaceSession(
  organizationId: string,
  userId: string,
  input: ValidateQrForFaceInput
) {
  const now = new Date();

  const challenge = await prisma.qrChallenge.findUnique({
    where: { challengeToken: input.token },
    include: { qrCode: { include: { location: true } } },
  });

  let qrCode;
  let qrChallengeId: string | undefined;

  if (challenge) {
    if (challenge.organizationId !== organizationId) {
      throw new AppError('QR code does not belong to your active organization', 403, 'QR_ORG_MISMATCH');
    }
    if (challenge.status !== 'PENDING') {
      throw new AppError('This dynamic QR challenge has already been used or revoked', 400, 'QR_REPLAY_OR_USED');
    }
    if (challenge.expiresAt < now) {
      throw new AppError('This dynamic QR code has expired', 400, 'QR_EXPIRED');
    }
    if (!challenge.qrCode.isActive || challenge.qrCode.deletedAt) {
      throw new AppError('This QR code has been revoked', 400, 'QR_REVOKED');
    }
    qrCode = challenge.qrCode;
    qrChallengeId = challenge.id;
  } else {
    const staticQr = await prisma.qrCode.findFirst({
      where: { token: input.token, organizationId, deletedAt: null },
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
      throw new AppError('Dynamic QR sessions require scanning a live rotating challenge', 400, 'INVALID_QR');
    }
    qrCode = staticQr;
  }

  if (
    qrCode.location?.latitude != null &&
    qrCode.location?.longitude != null &&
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

  const [membership, employee, student] = await Promise.all([
    prisma.membership.findFirst({
      where: { organizationId, userId, status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    }),
    prisma.employee.findFirst({
      where: { organizationId, userId, deletedAt: null, isActive: true },
      select: { id: true },
    }),
    prisma.student.findFirst({
      where: { organizationId, userId, deletedAt: null, isActive: true },
      select: { id: true },
    }),
  ]);

  if (!membership || (!employee && !student)) {
    throw new AppError(
      'Active organization membership and employee/student profile required.',
      403,
      'PROFILE_REQUIRED'
    );
  }

  const session = await createSessionInternal(
    organizationId,
    userId,
    qrCode.id,
    qrChallengeId
  );

  return {
    verificationSession: session,
    qrLabel: qrCode.label,
    locationName: qrCode.location?.name ?? null,
    padProtectionLevel: livenessDetectionProvider.protectionLevel,
  };
}

export async function createStandaloneFaceSession(
  organizationId: string,
  userId: string,
  input: CreateFaceSessionInput
) {
  const qr = await prisma.qrCode.findFirst({
    where: { id: input.qrCodeId, organizationId, isActive: true, deletedAt: null },
    select: { id: true },
  });
  if (!qr) {
    throw new AppError('Active QR code not found in organization', 404, 'INVALID_QR');
  }
  return createSessionInternal(organizationId, userId, qr.id, input.qrChallengeId);
}

export async function verifyFaceAndRecordAttendance(
  organizationId: string,
  userId: string,
  input: VerifyFaceAttendanceInput,
  meta: AuditMeta
) {
  const now = new Date();

  const session = await prisma.faceVerificationSession.findFirst({
    where: {
      id: input.verificationSessionId,
      organizationId,
      userId,
    },
    include: {
      qrCode: { include: { location: true } },
    },
  });

  if (!session) {
    throw new AppError('Verification session not found', 404, 'SESSION_NOT_FOUND');
  }
  if (session.nonce !== input.nonce) {
    throw new AppError('Invalid verification session nonce', 403, 'INVALID_SESSION_NONCE');
  }
  if (session.status !== 'PENDING' || session.consumedAt) {
    throw new AppError('Verification session has already been used', 400, 'SESSION_CONSUMED');
  }
  if (session.expiresAt < now) {
    await prisma.faceVerificationSession.update({
      where: { id: session.id },
      data: { status: 'EXPIRED' },
    });
    await prisma.faceVerificationAttempt.create({
      data: {
        organizationId,
        userId,
        verificationSessionId: session.id,
        status: 'FAILED_EXPIRED',
        failureReasonCode: 'SESSION_EXPIRED',
        protectionLevel: livenessDetectionProvider.protectionLevel,
        modelVersion: faceRecognitionProvider.modelVersion,
      },
    });
    throw new AppError('Face verification session expired. Please scan QR again.', 400, 'SESSION_EXPIRED');
  }
  if (session.attemptCount >= session.maxAttempts) {
    throw new AppError('Maximum verification attempts exceeded for this session.', 429, 'MAX_ATTEMPTS_EXCEEDED');
  }

  const enrollment = await prisma.faceEnrollment.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
  });

  if (
    !enrollment ||
    enrollment.status !== 'ACTIVE' ||
    !enrollment.encryptedTemplate ||
    !enrollment.encryptionIv ||
    !enrollment.encryptionAuthTag
  ) {
    throw new AppError('Active face enrollment is required.', 403, 'FACE_NOT_ENROLLED');
  }

  await prisma.faceVerificationSession.update({
    where: { id: session.id },
    data: { attemptCount: { increment: 1 } },
  });

  // 1. Liveness / PAD verification
  const expectedChallenge = session.livenessChallenge as { action: string; nonce: string };
  const livenessResult = await livenessDetectionProvider.verifyChallenge({
    framesBase64: input.framesBase64,
    expectedChallenge,
    submittedChallengeNonce: input.submittedChallengeNonce,
    challengeCreatedAt: session.createdAt,
  });

  if (!livenessResult.passed) {
    await prisma.faceVerificationAttempt.create({
      data: {
        organizationId,
        userId,
        verificationSessionId: session.id,
        status: 'FAILED_LIVENESS',
        failureReasonCode: livenessResult.resultCode,
        livenessResult: livenessResult.resultCode,
        protectionLevel: livenessResult.protectionLevel,
        modelVersion: enrollment.modelVersion,
      },
    });
    throw new AppError(
      livenessResult.reason || 'Face verification unsuccessful. Please try again or use the authorized alternative attendance process.',
      403,
      'LIVENESS_FAILED'
    );
  }

  // 2. Decrypt enrolled template & execute 1:1 verification via internal face service
  const enrolledEmbedding = decryptBiometricTemplate({
    encryptedTemplate: enrollment.encryptedTemplate,
    encryptionIv: enrollment.encryptionIv,
    encryptionAuthTag: enrollment.encryptionAuthTag,
    encryptionKeyVersion: enrollment.encryptionKeyVersion,
  });

  let compareResult;
  try {
    compareResult = await faceRecognitionProvider.verifyOneToOne(
      input.framesBase64[input.framesBase64.length - 1],
      enrolledEmbedding,
      env.FACE_SIMILARITY_THRESHOLD
    );
  } catch (err) {
    await prisma.faceVerificationAttempt.create({
      data: {
        organizationId,
        userId,
        verificationSessionId: session.id,
        status: 'FAILED_SERVICE_UNAVAILABLE',
        failureReasonCode: err instanceof AppError ? err.code : 'FACE_SERVICE_UNAVAILABLE',
        livenessResult: livenessResult.resultCode,
        protectionLevel: livenessResult.protectionLevel,
        modelVersion: enrollment.modelVersion,
      },
    });
    throw err;
  }

  if (!compareResult.matched) {
    await prisma.faceVerificationAttempt.create({
      data: {
        organizationId,
        userId,
        verificationSessionId: session.id,
        status: 'FAILED_MISMATCH',
        failureReasonCode: 'FACE_MISMATCH',
        livenessResult: livenessResult.resultCode,
        protectionLevel: livenessResult.protectionLevel,
        modelVersion: compareResult.modelVersion,
      },
    });
    throw new AppError(
      'Face verification unsuccessful. Please try again or use the authorized alternative attendance process.',
      403,
      'FACE_MISMATCH'
    );
  }

  // 3. Atomic transaction: consume session + QR challenge + record attendance
  const record = await withTenantRls(organizationId, async (tx) => {
    const consumedSession = await tx.faceVerificationSession.updateMany({
      where: { id: session.id, status: 'PENDING', consumedAt: null },
      data: { status: 'CONSUMED', consumedAt: now },
    });
    if (consumedSession.count !== 1) {
      throw new AppError('Verification session already consumed', 400, 'SESSION_CONSUMED');
    }

    if (session.qrChallengeId) {
      const consumedChallenge = await tx.qrChallenge.updateMany({
        where: { id: session.qrChallengeId, status: 'PENDING', expiresAt: { gte: now } },
        data: { status: 'VERIFIED', verifiedAt: now },
      });
      if (consumedChallenge.count !== 1) {
        throw new AppError('Dynamic QR challenge expired or already used', 400, 'QR_REPLAY_OR_USED');
      }
    }

    const [employee, student, org] = await Promise.all([
      tx.employee.findFirst({
        where: { organizationId, userId, deletedAt: null, isActive: true },
        select: { id: true, shiftId: true },
      }),
      tx.student.findFirst({
        where: { organizationId, userId, deletedAt: null, isActive: true },
        select: { id: true, classId: true, batchId: true },
      }),
      tx.organization.findFirst({
        where: { id: organizationId, deletedAt: null },
        select: { timezone: true, settings: true },
      }),
    ]);

    const subjectType: SubjectType =
      input.subjectType === 'STUDENT' && student
        ? 'STUDENT'
        : employee
          ? 'EMPLOYEE'
          : 'STUDENT';

    const rules = parseOrgBusinessRules(org?.settings, org?.timezone || 'UTC');
    const { utcDateOnly: attendanceDate } = getLocalTimeParts(now, rules.timezone);
    const sessionKey = session.qrCode.scheduleId ?? 'DEFAULT';

    const existing = await tx.attendanceRecord.findFirst({
      where: { organizationId, userId, attendanceDate, sessionKey },
    });

    if (existing && existing.checkInAt && existing.checkOutAt) {
      throw new AppError(
        'Duplicate attendance prevented: check-in and check-out already completed for today.',
        409,
        'DUPLICATE_ATTENDANCE'
      );
    }

    let savedRecord;
    if (existing && existing.checkInAt && !existing.checkOutAt) {
      const metrics = evaluateCheckOutMetrics({
        checkInAt: existing.checkInAt,
        checkOutAt: now,
        breakMinutes: rules.defaultBreakMinutes,
        halfDayThresholdMinutes: rules.halfDayThresholdMinutes,
        standardWorkMinutes: rules.standardWorkMinutes,
        currentStatus: existing.status,
      });
      savedRecord = await tx.attendanceRecord.update({
        where: { id: existing.id },
        data: {
          checkOutAt: now,
          workedMinutes: metrics.workedMinutes,
          overtimeMinutes: metrics.overtimeMinutes,
          isMissingCheckOut: false,
          faceVerificationSessionId: session.id,
          metadata: {
            ...((existing.metadata as Record<string, unknown>) ?? {}),
            faceVerifiedCheckOut: true,
            padProtectionLevel: livenessResult.protectionLevel,
          },
        },
      });
    } else {
      savedRecord = await tx.attendanceRecord.create({
        data: {
          organizationId,
          userId,
          subjectType,
          locationId: session.qrCode.locationId,
          scheduleId: session.qrCode.scheduleId,
          shiftId: employee?.shiftId ?? null,
          classId: student?.classId ?? null,
          batchId: student?.batchId ?? null,
          qrCodeId: session.qrCodeId,
          faceVerificationSessionId: session.id,
          attendanceDate,
          sessionKey,
          checkInAt: now,
          status: 'PRESENT',
          source: 'QR_SCAN',
          metadata: {
            faceVerifiedCheckIn: true,
            padProtectionLevel: livenessResult.protectionLevel,
            modelVersion: compareResult.modelVersion,
          },
        },
      });
    }

    await tx.faceVerificationAttempt.create({
      data: {
        organizationId,
        userId,
        verificationSessionId: session.id,
        status: 'PASSED',
        livenessResult: livenessResult.resultCode,
        protectionLevel: livenessResult.protectionLevel,
        modelVersion: compareResult.modelVersion,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: meta.actorUserId,
        action: 'QR_FACE_ATTENDANCE_VERIFIED',
        entityType: 'AttendanceRecord',
        entityId: savedRecord.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: {
          verificationSessionId: session.id,
          protectionLevel: livenessResult.protectionLevel,
          modelVersion: compareResult.modelVersion,
        },
      },
    });

    return savedRecord;
  });

  const dateStr = record.attendanceDate.toISOString().slice(0, 10);
  void dispatchNotificationSafe({
    organizationId,
    userId,
    type: 'ATTENDANCE_SUCCESS',
    title: 'Attendance Marked (QR + Face)',
    body: `Face verified. Attendance recorded successfully on ${dateStr}.`,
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

  return {
    record,
    padProtectionLevel: livenessResult.protectionLevel,
    message: 'Face verified. Attendance recorded successfully.',
  };
}

export async function listVerificationHistory(
  organizationId: string,
  requesterUserId: string,
  canViewAll: boolean,
  query: ListFaceHistoryQuery
) {
  const { page, limit, userId, status } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.FaceVerificationAttemptWhereInput = {
    organizationId,
    ...(canViewAll ? (userId ? { userId } : {}) : { userId: requesterUserId }),
    ...(status ? { status } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.faceVerificationAttempt.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userId: true,
        verificationSessionId: true,
        status: true,
        failureReasonCode: true,
        livenessResult: true,
        protectionLevel: true,
        modelVersion: true,
        createdAt: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    }),
    prisma.faceVerificationAttempt.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function listOrganizationEnrollments(
  organizationId: string,
  query: ListEnrollmentsQuery
) {
  const { page, limit, status } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.FaceEnrollmentWhereInput = {
    organizationId,
    ...(status ? { status } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.faceEnrollment.findMany({
      where,
      skip,
      take,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        userId: true,
        status: true,
        modelVersion: true,
        encryptionKeyVersion: true,
        consentVersion: true,
        consentedAt: true,
        enrolledAt: true,
        revokedAt: true,
        updatedAt: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    }),
    prisma.faceEnrollment.count({ where }),
  ]);

  return { items, pagination: buildPaginationMeta(page, limit, total) };
}

export async function getFaceSystemHealth() {
  const serviceHealth = await faceRecognitionProvider.healthCheck();
  return {
    providerName: faceRecognitionProvider.name,
    modelVersion: faceRecognitionProvider.modelVersion,
    serviceAvailable: serviceHealth.available,
    serviceDetail: serviceHealth.detail,
    padMode: env.FACE_PAD_MODE,
    padProtectionLevel: livenessDetectionProvider.protectionLevel,
    encryptionKeyConfigured: Boolean(env.FACE_TEMPLATE_ENCRYPTION_KEY),
    encryptionKeyVersion: env.FACE_ENCRYPTION_KEY_VERSION,
    similarityThreshold: env.FACE_SIMILARITY_THRESHOLD,
  };
}
