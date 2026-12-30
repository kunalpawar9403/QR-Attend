import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  CreateParentInput,
  LinkStudentInput,
  ListParentsQuery,
  UpdateParentInput,
} from './parents.schema';
import {
  createParent,
  deleteParent,
  getParentById,
  linkStudentToParent,
  listParents,
  updateParent,
} from './parents.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listParents(
    req.auth!.organizationId!,
    req.query as unknown as ListParentsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const parent = await getParentById(req.auth!.organizationId!, req.params.id as string);
  sendSuccess(res, parent);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const parent = await createParent(
    req.auth!.organizationId!,
    req.body as CreateParentInput
  );
  sendCreated(res, parent);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const parent = await updateParent(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateParentInput
  );
  sendSuccess(res, parent);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await deleteParent(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});

export const linkStudent = asyncHandler(async (req: Request, res: Response) => {
  const link = await linkStudentToParent(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as LinkStudentInput
  );
  sendCreated(res, link);
});
