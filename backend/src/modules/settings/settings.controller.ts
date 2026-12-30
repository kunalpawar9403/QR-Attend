import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendNoContent, sendPaginated, sendSuccess } from '../../utils/response';
import type {
  CreateHolidayInput,
  CreateLocationInput,
  CreateScheduleInput,
  CreateShiftInput,
  ListSettingsQuery,
  UpdateHolidayInput,
  UpdateLocationInput,
  UpdateOrgSettingsInput,
  UpdateScheduleInput,
  UpdateShiftInput,
} from './settings.schema';
import {
  createHoliday,
  createLocation,
  createSchedule,
  createShift,
  deleteHoliday,
  deleteLocation,
  deleteSchedule,
  deleteShift,
  getOrganizationSettings,
  listAuditLogs,
  listHolidays,
  listLocations,
  listNotifications,
  listSchedules,
  listShifts,
  markNotificationRead,
  updateHoliday,
  updateLocation,
  updateOrganizationSettings,
  updateSchedule,
  updateShift,
} from './settings.service';

export const getSettings = asyncHandler(async (req: Request, res: Response) => {
  const settings = await getOrganizationSettings(req.auth!.organizationId!);
  sendSuccess(res, settings);
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const updated = await updateOrganizationSettings(
    req.auth!.organizationId!,
    req.body as UpdateOrgSettingsInput
  );
  sendSuccess(res, updated);
});

export const getLocations = asyncHandler(async (req: Request, res: Response) => {
  const result = await listLocations(
    req.auth!.organizationId!,
    req.query as unknown as ListSettingsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const addLocation = asyncHandler(async (req: Request, res: Response) => {
  const location = await createLocation(
    req.auth!.organizationId!,
    req.body as CreateLocationInput
  );
  sendCreated(res, location);
});

export const editLocation = asyncHandler(async (req: Request, res: Response) => {
  const location = await updateLocation(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateLocationInput
  );
  sendSuccess(res, location);
});

export const removeLocation = asyncHandler(async (req: Request, res: Response) => {
  await deleteLocation(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});

export const getShifts = asyncHandler(async (req: Request, res: Response) => {
  const result = await listShifts(
    req.auth!.organizationId!,
    req.query as unknown as ListSettingsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const addShift = asyncHandler(async (req: Request, res: Response) => {
  const shift = await createShift(
    req.auth!.organizationId!,
    req.body as CreateShiftInput
  );
  sendCreated(res, shift);
});

export const editShift = asyncHandler(async (req: Request, res: Response) => {
  const shift = await updateShift(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateShiftInput
  );
  sendSuccess(res, shift);
});

export const removeShift = asyncHandler(async (req: Request, res: Response) => {
  await deleteShift(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});

export const getHolidays = asyncHandler(async (req: Request, res: Response) => {
  const result = await listHolidays(
    req.auth!.organizationId!,
    req.query as unknown as ListSettingsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const addHoliday = asyncHandler(async (req: Request, res: Response) => {
  const holiday = await createHoliday(
    req.auth!.organizationId!,
    req.body as CreateHolidayInput
  );
  sendCreated(res, holiday);
});

export const editHoliday = asyncHandler(async (req: Request, res: Response) => {
  const holiday = await updateHoliday(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateHolidayInput
  );
  sendSuccess(res, holiday);
});

export const removeHoliday = asyncHandler(async (req: Request, res: Response) => {
  await deleteHoliday(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});

export const getSchedules = asyncHandler(async (req: Request, res: Response) => {
  const result = await listSchedules(
    req.auth!.organizationId!,
    req.query as unknown as ListSettingsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const addSchedule = asyncHandler(async (req: Request, res: Response) => {
  const schedule = await createSchedule(
    req.auth!.organizationId!,
    req.body as CreateScheduleInput
  );
  sendCreated(res, schedule);
});

export const editSchedule = asyncHandler(async (req: Request, res: Response) => {
  const schedule = await updateSchedule(
    req.auth!.organizationId!,
    req.params.id as string,
    req.body as UpdateScheduleInput
  );
  sendSuccess(res, schedule);
});

export const removeSchedule = asyncHandler(async (req: Request, res: Response) => {
  await deleteSchedule(req.auth!.organizationId!, req.params.id as string);
  sendNoContent(res);
});

export const getNotifications = asyncHandler(async (req: Request, res: Response) => {
  const result = await listNotifications(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.query as unknown as ListSettingsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});

export const readNotification = asyncHandler(async (req: Request, res: Response) => {
  const updated = await markNotificationRead(
    req.auth!.organizationId!,
    req.auth!.userId,
    req.params.id as string
  );
  sendSuccess(res, updated);
});

export const getAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAuditLogs(
    req.auth!.organizationId!,
    req.query as unknown as ListSettingsQuery
  );
  sendPaginated(res, result.items, result.pagination);
});
