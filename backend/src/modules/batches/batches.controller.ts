import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type { CreateBatchInput, ListBatchesQuery, UpdateBatchInput } from './batches.schema';
import {
  createBatch,
  deleteBatch,
  getBatchById,
  listBatches,
  updateBatch,
} from './batches.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listBatches(
    req.auth!.organizationId!,
    req.query as unknown as ListBatchesQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const batch = await getBatchById(req.auth!.organizationId!, req.params.id as string);
  sendSuccess(res, batch);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const batch = await createBatch(
    req.auth!.organizationId!,
    req.body as CreateBatchInput
  );
  sendCreated(res, batch);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const batch = await updateBatch(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateBatchInput
  );
  sendSuccess(res, batch);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await deleteBatch(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});
