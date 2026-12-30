import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { faceVerifyRateLimiter } from '../../middleware/rateLimit';
import { validateRequest } from '../../middleware/validateRequest';
import {
  completeFaceEnrollment,
  createFaceSession,
  enrollmentStatus,
  faceSystemHealth,
  listEnrollments,
  listFaceHistory,
  revokeFaceEnrollment,
  startFaceEnrollment,
  validateQrForFace,
  verifyFaceAttendance,
  withdrawFaceConsent,
} from './face.controller';
import {
  completeEnrollmentSchema,
  createFaceSessionSchema,
  listEnrollmentsQuerySchema,
  listFaceHistoryQuerySchema,
  revokeEnrollmentSchema,
  startEnrollmentSchema,
  validateQrForFaceSchema,
  verifyFaceAttendanceSchema,
} from './face.schema';

const faceRouter = Router();

faceRouter.use(authenticate, requireOrganization);

// User Enrollment & Consent
faceRouter.get('/enrollment/status', enrollmentStatus);
faceRouter.post(
  '/enrollment/start',
  validateRequest({ body: startEnrollmentSchema }),
  startFaceEnrollment
);
faceRouter.post(
  '/enrollment/complete',
  faceVerifyRateLimiter,
  validateRequest({ body: completeEnrollmentSchema }),
  completeFaceEnrollment
);
faceRouter.post(
  '/enrollment/revoke',
  validateRequest({ body: revokeEnrollmentSchema }),
  revokeFaceEnrollment
);
faceRouter.post('/consent/withdraw', withdrawFaceConsent);

// QR + Face Verification Flow
faceRouter.post(
  '/qr/validate',
  faceVerifyRateLimiter,
  validateRequest({ body: validateQrForFaceSchema }),
  validateQrForFace
);
faceRouter.post(
  '/session',
  faceVerifyRateLimiter,
  validateRequest({ body: createFaceSessionSchema }),
  createFaceSession
);
faceRouter.post(
  '/verify',
  faceVerifyRateLimiter,
  validateRequest({ body: verifyFaceAttendanceSchema }),
  verifyFaceAttendance
);

// History & Admin Management
faceRouter.get(
  '/history',
  validateRequest({ query: listFaceHistoryQuerySchema }),
  listFaceHistory
);
faceRouter.get(
  '/enrollments',
  requirePermissions('users:update'),
  validateRequest({ query: listEnrollmentsQuerySchema }),
  listEnrollments
);
faceRouter.get(
  '/health',
  requirePermissions('settings:update'),
  faceSystemHealth
);

export { faceRouter };
