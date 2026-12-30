import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requireOrganizationTypes,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import {
  addHoliday,
  addLocation,
  addSchedule,
  addShift,
  editHoliday,
  editLocation,
  editSchedule,
  editShift,
  getAuditLogs,
  getHolidays,
  getLocations,
  getNotifications,
  getSchedules,
  getSettings,
  getShifts,
  readNotification,
  removeHoliday,
  removeLocation,
  removeSchedule,
  removeShift,
  updateSettings,
} from './settings.controller';
import {
  createHolidaySchema,
  createLocationSchema,
  createScheduleSchema,
  createShiftSchema,
  listSettingsQuerySchema,
  updateHolidaySchema,
  updateLocationSchema,
  updateOrgSettingsSchema,
  updateScheduleSchema,
  updateShiftSchema,
} from './settings.schema';

const settingsRouter = Router();

settingsRouter.use(authenticate, requireOrganization);

settingsRouter.get('/', getSettings);
settingsRouter.patch(
  '/',
  requirePermissions('settings:update'),
  validateRequest({ body: updateOrgSettingsSchema }),
  updateSettings
);

settingsRouter.get('/locations', validateRequest({ query: listSettingsQuerySchema }), getLocations);
settingsRouter.post(
  '/locations',
  requirePermissions('settings:update'),
  validateRequest({ body: createLocationSchema }),
  addLocation
);
settingsRouter.patch(
  '/locations/:id',
  requirePermissions('settings:update'),
  validateRequest({ params: uuidParamSchema, body: updateLocationSchema }),
  editLocation
);
settingsRouter.delete(
  '/locations/:id',
  requirePermissions('settings:update'),
  validateRequest({ params: uuidParamSchema }),
  removeLocation
);

settingsRouter.get(
  '/shifts',
  requireOrganizationTypes('CORPORATE', 'OTHER'),
  validateRequest({ query: listSettingsQuerySchema }),
  getShifts
);
settingsRouter.post(
  '/shifts',
  requireOrganizationTypes('CORPORATE', 'OTHER'),
  requirePermissions('settings:update'),
  validateRequest({ body: createShiftSchema }),
  addShift
);
settingsRouter.patch(
  '/shifts/:id',
  requireOrganizationTypes('CORPORATE', 'OTHER'),
  requirePermissions('settings:update'),
  validateRequest({ params: uuidParamSchema, body: updateShiftSchema }),
  editShift
);
settingsRouter.delete(
  '/shifts/:id',
  requireOrganizationTypes('CORPORATE', 'OTHER'),
  requirePermissions('settings:update'),
  validateRequest({ params: uuidParamSchema }),
  removeShift
);

settingsRouter.get('/holidays', validateRequest({ query: listSettingsQuerySchema }), getHolidays);
settingsRouter.post(
  '/holidays',
  requirePermissions('settings:update'),
  validateRequest({ body: createHolidaySchema }),
  addHoliday
);
settingsRouter.patch(
  '/holidays/:id',
  requirePermissions('settings:update'),
  validateRequest({ params: uuidParamSchema, body: updateHolidaySchema }),
  editHoliday
);
settingsRouter.delete(
  '/holidays/:id',
  requirePermissions('settings:update'),
  validateRequest({ params: uuidParamSchema }),
  removeHoliday
);

settingsRouter.get(
  '/schedules',
  requireOrganizationTypes('SCHOOL', 'COLLEGE', 'COACHING', 'UNIVERSITY', 'TRAINING_CENTER'),
  validateRequest({ query: listSettingsQuerySchema }),
  getSchedules
);
settingsRouter.post(
  '/schedules',
  requireOrganizationTypes('SCHOOL', 'COLLEGE', 'COACHING', 'UNIVERSITY', 'TRAINING_CENTER'),
  requirePermissions('settings:update'),
  validateRequest({ body: createScheduleSchema }),
  addSchedule
);
settingsRouter.patch(
  '/schedules/:id',
  requireOrganizationTypes('SCHOOL', 'COLLEGE', 'COACHING', 'UNIVERSITY', 'TRAINING_CENTER'),
  requirePermissions('settings:update'),
  validateRequest({ params: uuidParamSchema, body: updateScheduleSchema }),
  editSchedule
);
settingsRouter.delete(
  '/schedules/:id',
  requireOrganizationTypes('SCHOOL', 'COLLEGE', 'COACHING', 'UNIVERSITY', 'TRAINING_CENTER'),
  requirePermissions('settings:update'),
  validateRequest({ params: uuidParamSchema }),
  removeSchedule
);

settingsRouter.get('/notifications', validateRequest({ query: listSettingsQuerySchema }), getNotifications);
settingsRouter.patch(
  '/notifications/:id/read',
  validateRequest({ params: uuidParamSchema }),
  readNotification
);

settingsRouter.get(
  '/audit-logs',
  requirePermissions('audit:read'),
  validateRequest({ query: listSettingsQuerySchema }),
  getAuditLogs
);

export { settingsRouter };
