import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import {
  auditHistory,
  bulkSession,
  checkIn,
  checkOut,
  create,
  flagMissing,
  list,
  listCorrections,
  requestCorrection,
  reviewCorrection,
  todayStatus,
  updateStatus,
} from './attendance.controller';
import {
  bulkSessionAttendanceSchema,
  checkInSchema,
  checkOutSchema,
  createAttendanceSchema,
  createCorrectionSchema,
  listAttendanceQuerySchema,
  reviewCorrectionSchema,
  updateAttendanceStatusSchema,
} from './attendance.schema';

const attendanceRouter = Router();

attendanceRouter.use(authenticate, requireOrganization);

attendanceRouter.get('/', validateRequest({ query: listAttendanceQuerySchema }), list);
attendanceRouter.get('/today-status', todayStatus);
attendanceRouter.post(
  '/',
  requirePermissions('attendance:create'),
  validateRequest({ body: createAttendanceSchema }),
  create
);
attendanceRouter.post(
  '/check-in',
  validateRequest({ body: checkInSchema }),
  checkIn
);
attendanceRouter.post(
  '/check-out',
  validateRequest({ body: checkOutSchema }),
  checkOut
);
attendanceRouter.post(
  '/flag-missing-checkouts',
  requirePermissions('attendance:review'),
  flagMissing
);
attendanceRouter.post(
  '/bulk-session',
  requirePermissions('attendance:create'),
  validateRequest({ body: bulkSessionAttendanceSchema }),
  bulkSession
);
attendanceRouter.patch(
  '/:id/status',
  requirePermissions('attendance:review'),
  validateRequest({ params: uuidParamSchema, body: updateAttendanceStatusSchema }),
  updateStatus
);

attendanceRouter.get('/audit', requirePermissions('audit:read'), auditHistory);
attendanceRouter.get('/corrections', listCorrections);
attendanceRouter.post(
  '/corrections',
  validateRequest({ body: createCorrectionSchema }),
  requestCorrection
);
attendanceRouter.patch(
  '/corrections/:id/review',
  requirePermissions('attendance:review'),
  validateRequest({ params: uuidParamSchema, body: reviewCorrectionSchema }),
  reviewCorrection
);

export { attendanceRouter };
