import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type { CreateClassInput, ListClassesQuery, UpdateClassInput } from './classes.schema';
import {
  createClass,
  deleteClass,
  getClassById,
  listClasses,
  updateClass,
} from './classes.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listClasses(
    req.auth!.organizationId!,
    req.query as unknown as ListClassesQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const item = await getClassById(req.auth!.organizationId!, req.params.id as string);
  sendSuccess(res, item);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const item = await createClass(
    req.auth!.organizationId!,
    req.body as CreateClassInput
  );
  sendCreated(res, item);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const item = await updateClass(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateClassInput
  );
  sendSuccess(res, item);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await deleteClass(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});
