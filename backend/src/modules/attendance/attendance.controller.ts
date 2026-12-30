import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendPaginated, sendSuccess } from '../../utils/response';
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
import {
  createAttendanceCorrection,
  flagMissingCheckOuts,
  getTodayAttendanceStatus,
  listAttendanceAuditLogs,
  listAttendanceCorrections,
  listAttendanceRecords,
  officeCheckIn,
  officeCheckOut,
  recordAttendance,
  recordBulkSessionAttendance,
  reviewAttendanceCorrection,
  updateAttendanceStatus,
} from './attendance.service';

export const todayStatus = asyncHandler(async (req: Request, res: Response) => {
  const result = await getTodayAttendanceStatus(
    req.auth!.organizationId!,
    req.auth!.userId
  );
  sendSuccess(res, result);
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAttendanceRecords(
    req.auth!.organizationId!,
    req.query as unknown as ListAttendanceQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const record = await recordAttendance(
    req.auth!.organizationId!,
    req.body as CreateAttendanceInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendCreated(res, record);
});

export const checkIn = asyncHandler(async (req: Request, res: Response) => {
  const record = await officeCheckIn(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as CheckInInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendCreated(res, record);
});

export const checkOut = asyncHandler(async (req: Request, res: Response) => {
  const record = await officeCheckOut(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as CheckOutInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, record);
});

export const flagMissing = asyncHandler(async (req: Request, res: Response) => {
  const result = await flagMissingCheckOuts(req.auth!.organizationId!, {
    actorUserId: req.auth!.userId,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });
  sendSuccess(res, result);
});

export const bulkSession = asyncHandler(async (req: Request, res: Response) => {
  const result = await recordBulkSessionAttendance(
    req.auth!.organizationId!,
    req.body as BulkSessionAttendanceInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendCreated(res, result);
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const record = await updateAttendanceStatus(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateAttendanceStatusInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, record);
});

export const listCorrections = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);
  const status = req.query.status as 'PENDING' | 'APPROVED' | 'REJECTED' | undefined;
  const result = await listAttendanceCorrections(
    req.auth!.organizationId!,
    page,
    limit,
    status
  );
  sendPaginated(res, result.items, result.pagination);
});

export const requestCorrection = asyncHandler(async (req: Request, res: Response) => {
  const correction = await createAttendanceCorrection(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as CreateCorrectionInput
  );
  sendCreated(res, correction);
});

export const reviewCorrection = asyncHandler(async (req: Request, res: Response) => {
  const correction = await reviewAttendanceCorrection(
    req.auth!.organizationId!,
    req.params.id as string,
    req.auth!.userId,
    req.body as ReviewCorrectionInput
  );
  sendSuccess(res, correction);
});

export const auditHistory = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);
  const result = await listAttendanceAuditLogs(req.auth!.organizationId!, page, limit);
  sendPaginated(res, result.items, result.pagination);
});
