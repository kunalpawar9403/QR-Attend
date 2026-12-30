import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requireOrganizationTypes,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import { create, getById, linkStudent, list, remove, update } from './parents.controller';
import {
  createParentSchema,
  linkStudentSchema,
  listParentsQuerySchema,
  updateParentSchema,
} from './parents.schema';

const parentsRouter = Router();

parentsRouter.use(
  authenticate,
  requireOrganization,
  requireOrganizationTypes('SCHOOL', 'COLLEGE', 'COACHING', 'UNIVERSITY', 'TRAINING_CENTER')
);

/**
 * @openapi
 * /parents:
 *   get:
 *     tags: [Parents]
 *     summary: List parents in the active organization
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of parents
 */
parentsRouter.get('/', validateRequest({ query: listParentsQuerySchema }), list);
parentsRouter.post(
  '/',
  requirePermissions('parents:create'),
  validateRequest({ body: createParentSchema }),
  create
);
parentsRouter.get('/:id', validateRequest({ params: uuidParamSchema }), getById);
parentsRouter.patch(
  '/:id',
  requirePermissions('parents:update'),
  validateRequest({ params: uuidParamSchema, body: updateParentSchema }),
  update
);
parentsRouter.delete(
  '/:id',
  requirePermissions('parents:delete'),
  validateRequest({ params: uuidParamSchema }),
  remove
);
parentsRouter.post(
  '/:id/students',
  requirePermissions('parents:update'),
  validateRequest({ params: uuidParamSchema, body: linkStudentSchema }),
  linkStudent
);

export { parentsRouter };
