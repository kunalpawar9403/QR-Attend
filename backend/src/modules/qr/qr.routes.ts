import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { qrVerifyRateLimiter } from '../../middleware/rateLimit';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import {
  create,
  createChallenge,
  list,
  regenerate,
  remove,
  revoke,
  update,
  verifyScan,
} from './qr.controller';
import {
  createChallengeSchema,
  createQrCodeSchema,
  listQrCodesQuerySchema,
  updateQrCodeSchema,
  verifyQrScanSchema,
} from './qr.schema';

const qrRouter = Router();

qrRouter.use(authenticate, requireOrganization);

/**
 * @openapi
 * /qr:
 *   get:
 *     tags: [QR]
 *     summary: List QR codes in the active organization
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of QR codes
 */
qrRouter.get('/', validateRequest({ query: listQrCodesQuerySchema }), list);
qrRouter.post(
  '/',
  requirePermissions('qr:create'),
  validateRequest({ body: createQrCodeSchema }),
  create
);
qrRouter.patch(
  '/:id',
  requirePermissions('qr:create'),
  validateRequest({ params: uuidParamSchema, body: updateQrCodeSchema }),
  update
);
qrRouter.post(
  '/:id/revoke',
  requirePermissions('qr:create'),
  validateRequest({ params: uuidParamSchema }),
  revoke
);
qrRouter.post(
  '/:id/regenerate',
  requirePermissions('qr:create'),
  validateRequest({ params: uuidParamSchema }),
  regenerate
);
qrRouter.delete(
  '/:id',
  requirePermissions('qr:create'),
  validateRequest({ params: uuidParamSchema }),
  remove
);
qrRouter.post(
  '/challenges',
  requirePermissions('qr:create'),
  validateRequest({ body: createChallengeSchema }),
  createChallenge
);
qrRouter.post(
  '/verify',
  qrVerifyRateLimiter,
  validateRequest({ body: verifyQrScanSchema }),
  verifyScan
);

export { qrRouter };
