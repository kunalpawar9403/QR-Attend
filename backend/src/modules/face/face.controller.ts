import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendPaginated, sendSuccess } from '../../utils/response';
import {
  completeEnrollment,
  createStandaloneFaceSession,
  getEnrollmentStatus,
  getFaceSystemHealth,
  listOrganizationEnrollments,
  listVerificationHistory,
  revokeEnrollment,
  startEnrollment,
  validateQrAndCreateFaceSession,
  verifyFaceAndRecordAttendance,
  withdrawConsentAndDeleteBiometrics,
} from './face.service';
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

export const enrollmentStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = await getEnrollmentStatus(
    req.auth!.organizationId!,
    req.auth!.userId
  );
  sendSuccess(res, data);
});

export const startFaceEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const data = await startEnrollment(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as StartEnrollmentInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, data, 201);
});

export const completeFaceEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const data = await completeEnrollment(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as CompleteEnrollmentInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, data);
});

export const revokeFaceEnrollment = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as RevokeEnrollmentInput;
  const isAdmin =
    req.auth!.roleName === 'SUPER_ADMIN' ||
    req.auth!.roleName === 'ORGANIZATION_OWNER' ||
    req.auth!.roleName === 'ORGANIZATION_ADMIN' ||
    req.auth!.permissions.includes('users:update');

  const targetUserId = input.userId ?? req.auth!.userId;
  if (targetUserId !== req.auth!.userId && !isAdmin) {
    throw new AppError(
      'You can only revoke your own face enrollment',
      403,
      'FORBIDDEN'
    );
  }

  const data = await revokeEnrollment(
    req.auth!.organizationId!,
    targetUserId,
    input,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, data);
});

export const withdrawFaceConsent = asyncHandler(async (req: Request, res: Response) => {
  const data = await withdrawConsentAndDeleteBiometrics(
    req.auth!.organizationId!,
    req.auth!.userId,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, data);
});

export const validateQrForFace = asyncHandler(async (req: Request, res: Response) => {
  const data = await validateQrAndCreateFaceSession(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as ValidateQrForFaceInput
  );
  sendSuccess(res, data, 201);
});

export const createFaceSession = asyncHandler(async (req: Request, res: Response) => {
  const data = await createStandaloneFaceSession(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as CreateFaceSessionInput
  );
  sendSuccess(res, data, 201);
});

export const verifyFaceAttendance = asyncHandler(async (req: Request, res: Response) => {
  const data = await verifyFaceAndRecordAttendance(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as VerifyFaceAttendanceInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, data);
});

export const listFaceHistory = asyncHandler(async (req: Request, res: Response) => {
  const canViewAll =
    req.auth!.roleName === 'SUPER_ADMIN' ||
    req.auth!.roleName === 'ORGANIZATION_OWNER' ||
    req.auth!.roleName === 'ORGANIZATION_ADMIN' ||
    req.auth!.permissions.includes('reports:read');

  const query = req.query as unknown as ListFaceHistoryQuery;
  const result = await listVerificationHistory(
    req.auth!.organizationId!,
    req.auth!.userId,
    canViewAll,
    query
  );
  sendPaginated(res, result.items, result.pagination);
});

export const listEnrollments = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListEnrollmentsQuery;
  const result = await listOrganizationEnrollments(req.auth!.organizationId!, query);
  sendPaginated(res, result.items, result.pagination);
});

export const faceSystemHealth = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getFaceSystemHealth();
  sendSuccess(res, data);
});
