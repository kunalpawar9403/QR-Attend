import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  CreateLeaveInput,
  ListLeaveQuery,
  ReviewLeaveInput,
} from './leave.schema';
import {
  cancelLeaveRequest,
  createLeaveRequest,
  listLeaveRequests,
  reviewLeaveRequest,
} from './leave.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listLeaveRequests(
    req.auth!.organizationId!,
    req.query as unknown as ListLeaveQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const leave = await createLeaveRequest(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.body as CreateLeaveInput
  );
  sendCreated(res, leave);
});

export const review = asyncHandler(async (req: Request, res: Response) => {
  const leave = await reviewLeaveRequest(
    req.auth!.organizationId!,
    req.params.id as string,
    req.auth!.userId,
    req.body as ReviewLeaveInput
  );
  sendSuccess(res, leave);
});

export const cancel = asyncHandler(async (req: Request, res: Response) => {
  const leave = await cancelLeaveRequest(
    req.auth!.organizationId!,
    req.params.id as string,
    req.auth!.userId
  );
  sendSuccess(res, leave);
});
