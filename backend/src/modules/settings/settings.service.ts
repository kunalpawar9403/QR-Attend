import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta, getPaginationArgs } from '../../utils/pagination';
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

export async function getOrganizationSettings(organizationId: string) {
  const org = await prisma.organization.findFirst({
    where: { id: organizationId, deletedAt: null },
    select: {
      id: true,
      name: true,
      slug: true,
      joinCode: true,
      type: true,
      timezone: true,
      settings: true,
      subscription: true,
    },
  });
  if (!org) {
    throw new AppError('Organization not found', 404, 'NOT_FOUND');
  }
  return org;
}

export async function updateOrganizationSettings(
  organizationId: string,
  input: UpdateOrgSettingsInput
) {
  await getOrganizationSettings(organizationId);
  return prisma.organization.update({
    where: { id: organizationId },
    data: {
      ...(input.timezone ? { timezone: input.timezone } : {}),
      ...(input.settings ? { settings: input.settings as Prisma.InputJsonValue } : {}),
    },
    select: {
      id: true,
      timezone: true,
      settings: true,
      updatedAt: true,
    },
  });
}

export async function listLocations(organizationId: string, query: ListSettingsQuery) {
  const { skip, take } = getPaginationArgs(query.page, query.limit);
  const where: Prisma.LocationWhereInput = { organizationId, deletedAt: null };
  const [items, total] = await prisma.$transaction([
    prisma.location.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
    prisma.location.count({ where }),
  ]);
  return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
}

export async function createLocation(organizationId: string, input: CreateLocationInput) {
  return prisma.location.create({
    data: {
      organizationId,
      name: input.name,
      code: input.code,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      radiusMeters: input.radiusMeters,
    },
  });
}

export async function updateLocation(
  organizationId: string,
  id: string,
  input: UpdateLocationInput
) {
  const existing = await prisma.location.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) throw new AppError('Location not found', 404, 'NOT_FOUND');
  return prisma.location.update({ where: { id }, data: input });
}

export async function deleteLocation(organizationId: string, id: string) {
  const existing = await prisma.location.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) throw new AppError('Location not found', 404, 'NOT_FOUND');
  return prisma.location.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}

export async function listShifts(organizationId: string, query: ListSettingsQuery) {
  const { skip, take } = getPaginationArgs(query.page, query.limit);
  const where: Prisma.ShiftWhereInput = { organizationId, deletedAt: null };
  const [items, total] = await prisma.$transaction([
    prisma.shift.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
    prisma.shift.count({ where }),
  ]);
  return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
}

export async function createShift(organizationId: string, input: CreateShiftInput) {
  return prisma.shift.create({
    data: {
      organizationId,
      name: input.name,
      startTime: input.startTime,
      endTime: input.endTime,
      graceMinutes: input.graceMinutes,
    },
  });
}

export async function updateShift(
  organizationId: string,
  id: string,
  input: UpdateShiftInput
) {
  const existing = await prisma.shift.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) throw new AppError('Shift not found', 404, 'NOT_FOUND');
  return prisma.shift.update({ where: { id }, data: input });
}

export async function deleteShift(organizationId: string, id: string) {
  const existing = await prisma.shift.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) throw new AppError('Shift not found', 404, 'NOT_FOUND');
  return prisma.shift.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}

export async function listHolidays(organizationId: string, query: ListSettingsQuery) {
  const { skip, take } = getPaginationArgs(query.page, query.limit);
  const where: Prisma.HolidayWhereInput = { organizationId, deletedAt: null };
  const [items, total] = await prisma.$transaction([
    prisma.holiday.findMany({ where, skip, take, orderBy: { date: 'asc' } }),
    prisma.holiday.count({ where }),
  ]);
  return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
}

export async function createHoliday(organizationId: string, input: CreateHolidayInput) {
  return prisma.holiday.create({
    data: {
      organizationId,
      name: input.name,
      date: input.date,
      isRecurring: input.isRecurring,
      description: input.description,
    },
  });
}

export async function updateHoliday(
  organizationId: string,
  id: string,
  input: UpdateHolidayInput
) {
  const existing = await prisma.holiday.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) throw new AppError('Holiday not found', 404, 'NOT_FOUND');
  return prisma.holiday.update({ where: { id }, data: input });
}

export async function deleteHoliday(organizationId: string, id: string) {
  const existing = await prisma.holiday.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) throw new AppError('Holiday not found', 404, 'NOT_FOUND');
  return prisma.holiday.update({ where: { id }, data: { deletedAt: new Date() } });
}

export async function listSchedules(organizationId: string, query: ListSettingsQuery) {
  const { skip, take } = getPaginationArgs(query.page, query.limit);
  const where: Prisma.ScheduleWhereInput = { organizationId, deletedAt: null };
  const [items, total] = await prisma.$transaction([
    prisma.schedule.findMany({
      where,
      skip,
      take,
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      include: {
        department: { select: { id: true, name: true } },
        class: { select: { id: true, name: true } },
        batch: { select: { id: true, name: true } },
        location: { select: { id: true, name: true } },
        shift: { select: { id: true, name: true } },
      },
    }),
    prisma.schedule.count({ where }),
  ]);
  return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
}

export async function createSchedule(organizationId: string, input: CreateScheduleInput) {
  return prisma.schedule.create({
    data: {
      organizationId,
      name: input.name,
      departmentId: input.departmentId,
      classId: input.classId,
      batchId: input.batchId,
      locationId: input.locationId,
      shiftId: input.shiftId,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
    },
  });
}

export async function updateSchedule(
  organizationId: string,
  id: string,
  input: UpdateScheduleInput
) {
  const existing = await prisma.schedule.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) throw new AppError('Schedule not found', 404, 'NOT_FOUND');
  return prisma.schedule.update({ where: { id }, data: input });
}

export async function deleteSchedule(organizationId: string, id: string) {
  const existing = await prisma.schedule.findFirst({
    where: { id, organizationId, deletedAt: null },
  });
  if (!existing) throw new AppError('Schedule not found', 404, 'NOT_FOUND');
  return prisma.schedule.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}

export async function listNotifications(
  organizationId: string,
  userId: string,
  query: ListSettingsQuery
) {
  const { skip, take } = getPaginationArgs(query.page, query.limit);
  const where: Prisma.NotificationWhereInput = { organizationId, userId };
  const [items, total] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notification.count({ where }),
  ]);
  return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
}

export async function markNotificationRead(
  organizationId: string,
  userId: string,
  id: string
) {
  const existing = await prisma.notification.findFirst({
    where: { id, organizationId, userId },
  });
  if (!existing) throw new AppError('Notification not found', 404, 'NOT_FOUND');
  return prisma.notification.update({
    where: { id },
    data: { isRead: true, readAt: new Date() },
  });
}

export async function listAuditLogs(organizationId: string, query: ListSettingsQuery) {
  const { skip, take } = getPaginationArgs(query.page, query.limit);
  const where: Prisma.AuditLogWhereInput = { organizationId };
  const [items, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        actorUser: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);
  return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
}
