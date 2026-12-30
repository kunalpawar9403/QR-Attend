import { Router } from 'express';
import { authenticate, requireOrganization, requirePermissions } from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import { create, getById, list, listPlatform, listRoles, remove, update } from './organizations.controller';
import {
  createOrganizationSchema,
  listOrganizationsQuerySchema,
  updateOrganizationSchema,
} from './organizations.schema';

const organizationsRouter = Router();

organizationsRouter.use(authenticate);

/**
 * @openapi
 * /organizations:
 *   get:
 *     tags: [Organizations]
 *     summary: List organizations for the authenticated user
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Paginated list of organizations
 */
organizationsRouter.get(
  '/',
  validateRequest({ query: listOrganizationsQuerySchema }),
  list
);

organizationsRouter.get(
  '/platform',
  validateRequest({ query: listOrganizationsQuerySchema }),
  listPlatform
);

organizationsRouter.get('/roles', requireOrganization, listRoles);

organizationsRouter.post(
  '/',
  validateRequest({ body: createOrganizationSchema }),
  create
);

organizationsRouter.get(
  '/:id',
  validateRequest({ params: uuidParamSchema }),
  getById
);

organizationsRouter.patch(
  '/:id',
  requirePermissions('organizations:update'),
  validateRequest({ params: uuidParamSchema, body: updateOrganizationSchema }),
  update
);

organizationsRouter.delete(
  '/:id',
  requirePermissions('organizations:delete'),
  validateRequest({ params: uuidParamSchema }),
  remove
);

export { organizationsRouter };
