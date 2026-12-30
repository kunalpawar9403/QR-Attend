import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import {
  activate,
  approveRegistration,
  create,
  getById,
  list,
  listRegistrations,
  rejectRegistration,
  remove,
  suspend,
  update,
} from './users.controller';
import {
  approveRegistrationSchema,
  createUserSchema,
  listRegistrationsQuerySchema,
  listUsersQuerySchema,
  rejectRegistrationSchema,
  suspendUserSchema,
  updateUserSchema,
} from './users.schema';

const usersRouter = Router();

usersRouter.use(authenticate, requireOrganization);

/**
 * @openapi
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: List organization members
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of users
 */
usersRouter.get('/', validateRequest({ query: listUsersQuerySchema }), list);

usersRouter.get(
  '/registrations',
  requirePermissions('users:create'),
  validateRequest({ query: listRegistrationsQuerySchema }),
  listRegistrations
);

usersRouter.post(
  '/registrations/:id/approve',
  requirePermissions('users:create'),
  validateRequest({ params: uuidParamSchema, body: approveRegistrationSchema }),
  approveRegistration
);

usersRouter.post(
  '/registrations/:id/reject',
  requirePermissions('users:create'),
  validateRequest({ params: uuidParamSchema, body: rejectRegistrationSchema }),
  rejectRegistration
);

usersRouter.post(
  '/',
  requirePermissions('users:create'),
  validateRequest({ body: createUserSchema }),
  create
);

usersRouter.get('/:id', validateRequest({ params: uuidParamSchema }), getById);

usersRouter.patch(
  '/:id',
  requirePermissions('users:update'),
  validateRequest({ params: uuidParamSchema, body: updateUserSchema }),
  update
);

usersRouter.delete(
  '/:id',
  requirePermissions('users:delete'),
  validateRequest({ params: uuidParamSchema }),
  remove
);

usersRouter.patch(
  '/:id/activate',
  requirePermissions('users:suspend'),
  validateRequest({ params: uuidParamSchema }),
  activate
);

usersRouter.patch(
  '/:id/suspend',
  requirePermissions('users:suspend'),
  validateRequest({ params: uuidParamSchema, body: suspendUserSchema }),
  suspend
);

export { usersRouter };
