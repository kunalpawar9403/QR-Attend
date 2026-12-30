import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requireOrganizationTypes,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import { create, getById, list, remove, update } from './classes.controller';
import {
  createClassSchema,
  listClassesQuerySchema,
  updateClassSchema,
} from './classes.schema';

const classesRouter = Router();

classesRouter.use(
  authenticate,
  requireOrganization,
  requireOrganizationTypes('SCHOOL', 'COLLEGE', 'COACHING', 'UNIVERSITY', 'TRAINING_CENTER')
);

/**
 * @openapi
 * /classes:
 *   get:
 *     tags: [Classes]
 *     summary: List classes in the active organization
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of classes
 */
classesRouter.get('/', validateRequest({ query: listClassesQuerySchema }), list);
classesRouter.post(
  '/',
  requirePermissions('classes:create'),
  validateRequest({ body: createClassSchema }),
  create
);
classesRouter.get('/:id', validateRequest({ params: uuidParamSchema }), getById);
classesRouter.patch(
  '/:id',
  requirePermissions('classes:update'),
  validateRequest({ params: uuidParamSchema, body: updateClassSchema }),
  update
);
classesRouter.delete(
  '/:id',
  requirePermissions('classes:delete'),
  validateRequest({ params: uuidParamSchema }),
  remove
);

export { classesRouter };
