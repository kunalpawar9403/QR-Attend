import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  CreateDepartmentInput,
  ListDepartmentsQuery,
  UpdateDepartmentInput,
} from './departments.schema';
import {
  createDepartment,
  deleteDepartment,
  getDepartmentById,
  listDepartments,
  updateDepartment,
} from './departments.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listDepartments(
    req.auth!.organizationId!,
    req.query as unknown as ListDepartmentsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const department = await getDepartmentById(req.auth!.organizationId!, req.params.id as string);
  sendSuccess(res, department);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const department = await createDepartment(
    req.auth!.organizationId!,
    req.body as CreateDepartmentInput
  );
  sendCreated(res, department);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const department = await updateDepartment(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateDepartmentInput
  );
  sendSuccess(res, department);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await deleteDepartment(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});
