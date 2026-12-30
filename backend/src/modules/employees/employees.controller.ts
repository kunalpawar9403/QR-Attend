import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from './employees.schema';
import {
  createEmployee,
  deleteEmployee,
  getEmployeeById,
  listEmployees,
  updateEmployee,
} from './employees.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listEmployees(
    req.auth!.organizationId!,
    req.query as unknown as ListEmployeesQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const employee = await getEmployeeById(req.auth!.organizationId!, req.params.id as string);
  sendSuccess(res, employee);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const employee = await createEmployee(
    req.auth!.organizationId!,
    req.body as CreateEmployeeInput
  );
  sendCreated(res, employee);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const employee = await updateEmployee(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateEmployeeInput
  );
  sendSuccess(res, employee);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await deleteEmployee(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});
