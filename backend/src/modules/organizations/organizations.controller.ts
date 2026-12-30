import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  CreateOrganizationInput,
  ListOrganizationsQuery,
  UpdateOrganizationInput,
} from './organizations.schema';
import {
  createOrganizationForUser,
  getOrganizationById,
  listOrganizationRoles,
  listPlatformOrganizations,
  listUserOrganizations,
  softDeleteOrganization,
  updateOrganization,
} from './organizations.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listUserOrganizations(
    req.auth!.userId,
    req.query as unknown as ListOrganizationsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const org = await getOrganizationById(req.params.id as string);
  sendSuccess(res, org);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const org = await createOrganizationForUser(
    req.auth!.userId,
    req.body as CreateOrganizationInput
  );
  sendCreated(res, org);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const org = await updateOrganization(
    req.params.id as string,
    req.body as UpdateOrganizationInput
  );
  sendSuccess(res, org);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await softDeleteOrganization(req.params.id as string);
  sendNoContent(res);
});

export const listPlatform = asyncHandler(async (req: Request, res: Response) => {
  const result = await listPlatformOrganizations(
    req.auth!.userId,
    req.query as unknown as ListOrganizationsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const listRoles = asyncHandler(async (req: Request, res: Response) => {
  const roles = await listOrganizationRoles(req.auth!.organizationId!);
  sendSuccess(res, roles);
});
