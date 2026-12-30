import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requireOrganizationTypes,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import { create, getById, list, remove, update } from './batches.controller';
import {
  createBatchSchema,
  listBatchesQuerySchema,
  updateBatchSchema,
} from './batches.schema';

const batchesRouter = Router();

batchesRouter.use(
  authenticate,
  requireOrganization,
  requireOrganizationTypes('SCHOOL', 'COLLEGE', 'COACHING', 'UNIVERSITY', 'TRAINING_CENTER')
);

/**
 * @openapi
 * /batches:
 *   get:
 *     tags: [Batches]
 *     summary: List batches in the active organization
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of batches
 */
batchesRouter.get('/', validateRequest({ query: listBatchesQuerySchema }), list);
batchesRouter.post(
  '/',
  requirePermissions('batches:create'),
  validateRequest({ body: createBatchSchema }),
  create
);
batchesRouter.get('/:id', validateRequest({ params: uuidParamSchema }), getById);
batchesRouter.patch(
  '/:id',
  requirePermissions('batches:update'),
  validateRequest({ params: uuidParamSchema, body: updateBatchSchema }),
  update
);
batchesRouter.delete(
  '/:id',
  requirePermissions('batches:delete'),
  validateRequest({ params: uuidParamSchema }),
  remove
);

export { batchesRouter };
