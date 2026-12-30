import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requireOrganizationTypes,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import { create, getById, list, remove, update } from './departments.controller';
import {
  createDepartmentSchema,
  listDepartmentsQuerySchema,
  updateDepartmentSchema,
} from './departments.schema';

const departmentsRouter = Router();

departmentsRouter.use(
  authenticate,
  requireOrganization,
  requireOrganizationTypes('CORPORATE', 'SCHOOL', 'COLLEGE', 'UNIVERSITY', 'OTHER')
);

/**
 * @openapi
 * /departments:
 *   get:
 *     tags: [Departments]
 *     summary: List departments in the active organization
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of departments
 */
departmentsRouter.get('/', validateRequest({ query: listDepartmentsQuerySchema }), list);
departmentsRouter.post(
  '/',
  requirePermissions('departments:create'),
  validateRequest({ body: createDepartmentSchema }),
  create
);
departmentsRouter.get('/:id', validateRequest({ params: uuidParamSchema }), getById);
departmentsRouter.patch(
  '/:id',
  requirePermissions('departments:update'),
  validateRequest({ params: uuidParamSchema, body: updateDepartmentSchema }),
  update
);
departmentsRouter.delete(
  '/:id',
  requirePermissions('departments:delete'),
  validateRequest({ params: uuidParamSchema }),
  remove
);

export { departmentsRouter };
