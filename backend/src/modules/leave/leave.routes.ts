import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import { cancel, create, list, review } from './leave.controller';
import {
  createLeaveSchema,
  listLeaveQuerySchema,
  reviewLeaveSchema,
} from './leave.schema';

const leaveRouter = Router();

leaveRouter.use(authenticate, requireOrganization);

/**
 * @openapi
 * /leave:
 *   get:
 *     tags: [Leave]
 *     summary: List leave requests in the active organization
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of leave requests
 */
leaveRouter.get('/', validateRequest({ query: listLeaveQuerySchema }), list);
leaveRouter.post('/', validateRequest({ body: createLeaveSchema }), create);
leaveRouter.patch(
  '/:id/review',
  requirePermissions('leave:review'),
  validateRequest({ params: uuidParamSchema, body: reviewLeaveSchema }),
  review
);
leaveRouter.patch(
  '/:id/cancel',
  validateRequest({ params: uuidParamSchema }),
  cancel
);

export { leaveRouter };
