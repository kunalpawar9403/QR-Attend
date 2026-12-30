import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requireOrganizationTypes,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import { uuidParamSchema } from '../../utils/pagination';
import { create, getById, list, remove, update } from './students.controller';
import {
  createStudentSchema,
  listStudentsQuerySchema,
  updateStudentSchema,
} from './students.schema';

const studentsRouter = Router();

studentsRouter.use(
  authenticate,
  requireOrganization,
  requireOrganizationTypes('SCHOOL', 'COLLEGE', 'COACHING', 'UNIVERSITY', 'TRAINING_CENTER')
);

/**
 * @openapi
 * /students:
 *   get:
 *     tags: [Students]
 *     summary: List students in the active organization
 *     security:
 *       - BearerAuth: []
 *       - OrganizationHeader: []
 *     responses:
 *       200:
 *         description: Paginated list of students
 */
studentsRouter.get('/', validateRequest({ query: listStudentsQuerySchema }), list);
studentsRouter.post(
  '/',
  requirePermissions('students:create'),
  validateRequest({ body: createStudentSchema }),
  create
);
studentsRouter.get('/:id', validateRequest({ params: uuidParamSchema }), getById);
studentsRouter.patch(
  '/:id',
  requirePermissions('students:update'),
  validateRequest({ params: uuidParamSchema, body: updateStudentSchema }),
  update
);
studentsRouter.delete(
  '/:id',
  requirePermissions('students:delete'),
  validateRequest({ params: uuidParamSchema }),
  remove
);

export { studentsRouter };
