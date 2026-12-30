import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from '../../config/swagger';
import { attendanceRouter } from '../../modules/attendance/attendance.routes';
import { authRouter } from '../../modules/auth/auth.routes';
import { batchesRouter } from '../../modules/batches/batches.routes';
import { classesRouter } from '../../modules/classes/classes.routes';
import { departmentsRouter } from '../../modules/departments/departments.routes';
import { employeesRouter } from '../../modules/employees/employees.routes';
import { faceRouter } from '../../modules/face/face.routes';
import { healthRouter } from '../../modules/health/health.routes';
import { leaveRouter } from '../../modules/leave/leave.routes';
import { organizationsRouter } from '../../modules/organizations/organizations.routes';
import { parentsRouter } from '../../modules/parents/parents.routes';
import { qrRouter } from '../../modules/qr/qr.routes';
import { reportsRouter } from '../../modules/reports/reports.routes';
import { settingsRouter } from '../../modules/settings/settings.routes';
import { studentsRouter } from '../../modules/students/students.routes';
import { usersRouter } from '../../modules/users/users.routes';

const v1Router = Router();

// Health Check
v1Router.use('/health', healthRouter);

// Domain Modules
v1Router.use('/auth', authRouter);
v1Router.use('/organizations', organizationsRouter);
v1Router.use('/users', usersRouter);
v1Router.use('/employees', employeesRouter);
v1Router.use('/students', studentsRouter);
v1Router.use('/parents', parentsRouter);
v1Router.use('/departments', departmentsRouter);
v1Router.use('/classes', classesRouter);
v1Router.use('/batches', batchesRouter);
v1Router.use('/attendance', attendanceRouter);
v1Router.use('/qr', qrRouter);
v1Router.use('/face', faceRouter);
v1Router.use('/reports', reportsRouter);
v1Router.use('/leave', leaveRouter);
v1Router.use('/settings', settingsRouter);

// OpenAPI / Swagger Documentation
v1Router.get('/docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});
v1Router.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

export { v1Router };
