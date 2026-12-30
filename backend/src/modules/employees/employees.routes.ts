import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requireOrganizationTypes,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import { create, getById, list, remove, update } from './employees.controller';
import {
  createEmployeeSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from './employees.schema';

const employeesRouter = Router();

employeesRouter.use(
  authenticate,
  requireOrganization,
  requireOrganizationTypes('CORPORATE', 'OTHER')
);

/**
 * @openapi
 * /employees:
 *   get:
 *     tags: [Employees]
 *     summary: List employees in the active organization
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of employees
 */
employeesRouter.get('/', validateRequest({ query: listEmployeesQuerySchema }), list);
employeesRouter.post(
  '/',
  requirePermissions('employees:create'),
  validateRequest({ body: createEmployeeSchema }),
  create
);
employeesRouter.get('/:id', validateRequest({ params: uuidParamSchema }), getById);
employeesRouter.patch(
  '/:id',
  requirePermissions('employees:update'),
  validateRequest({ params: uuidParamSchema, body: updateEmployeeSchema }),
  update
);
employeesRouter.delete(
  '/:id',
  requirePermissions('employees:delete'),
  validateRequest({ params: uuidParamSchema }),
  remove
);

export { employeesRouter };
