import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  CreateChallengeInput,
  CreateQrCodeInput,
  ListQrCodesQuery,
  UpdateQrCodeInput,
  VerifyQrScanInput,
} from './qr.schema';
import {
  createQrCode,
  deleteQrCode,
  issueQrChallenge,
  listQrCodes,
  regenerateQrCode,
  revokeQrCode,
  updateQrCode,
  verifyQrAndCheckIn,
} from './qr.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listQrCodes(
    req.auth!.organizationId!,
    req.query as unknown as ListQrCodesQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const qr = await createQrCode(
    req.auth!.organizationId!,
    req.body as CreateQrCodeInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendCreated(res, qr);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const qr = await updateQrCode(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateQrCodeInput
  );
  sendSuccess(res, qr);
});

export const revoke = asyncHandler(async (req: Request, res: Response) => {
  const qr = await revokeQrCode(
    req.auth!.organizationId!,
    req.params.id as string,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, qr);
});

export const regenerate = asyncHandler(async (req: Request, res: Response) => {
  const qr = await regenerateQrCode(
    req.auth!.organizationId!,
    req.params.id as string,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, qr);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await deleteQrCode(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});

export const createChallenge = asyncHandler(async (req: Request, res: Response) => {
  const challenge = await issueQrChallenge(
    req.auth!.organizationId!,
    req.body as CreateChallengeInput
  );
  sendCreated(res, challenge);
});

export const verifyScan = asyncHandler(async (req: Request, res: Response) => {
  const record = await verifyQrAndCheckIn(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as VerifyQrScanInput,
    {
      actorUserId: req.auth!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }
  );
  sendSuccess(res, record, 201);
});
