import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  ApproveRegistrationInput,
  CreateUserInput,
  ListRegistrationsQuery,
  ListUsersQuery,
  RejectRegistrationInput,
  SuspendUserInput,
  UpdateUserInput,
} from './users.schema';
import {
  activateOrganizationUser,
  approveRegistrationRequest,
  createOrganizationUser,
  getOrganizationUser,
  listOrganizationUsers,
  listRegistrationRequests,
  rejectRegistrationRequest,
  removeOrganizationUser,
  suspendOrganizationUser,
  updateOrganizationUser,
} from './users.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await listOrganizationUsers(
    req.auth!.organizationId!,
    req.query as unknown as ListUsersQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const user = await getOrganizationUser(req.auth!.organizationId!, req.params.id as string);
  sendSuccess(res, user);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const user = await createOrganizationUser(
    req.auth!.organizationId!,
    req.body as CreateUserInput
  );
  sendCreated(res, user);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const user = await updateOrganizationUser(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateUserInput
  );
  sendSuccess(res, user);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await removeOrganizationUser(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});

export const activate = asyncHandler(async (req: Request, res: Response) => {
  const [user] = await activateOrganizationUser(
    req.auth!.organizationId!,
    req.params.id as string
  );
  sendSuccess(res, user);
});

export const suspend = asyncHandler(async (req: Request, res: Response) => {
  const { reason } = req.body as SuspendUserInput;
  const [user] = await suspendOrganizationUser(
    req.auth!.organizationId!,
    req.params.id as string,
    reason
  );
  sendSuccess(res, user);
});

export const listRegistrations = asyncHandler(async (req: Request, res: Response) => {
  const result = await listRegistrationRequests(
    req.auth!.organizationId!,
    req.query as unknown as ListRegistrationsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const approveRegistration = asyncHandler(async (req: Request, res: Response) => {
  const result = await approveRegistrationRequest(
    req.auth!.organizationId!,
    req.params.id as string,
    req.auth!.userId,
    req.body as ApproveRegistrationInput
  );
  sendSuccess(res, result);
});

export const rejectRegistration = asyncHandler(async (req: Request, res: Response) => {
  const result = await rejectRegistrationRequest(
    req.auth!.organizationId!,
    req.params.id as string,
    req.auth!.userId,
    req.body as RejectRegistrationInput
  );
  sendSuccess(res, result);
});
