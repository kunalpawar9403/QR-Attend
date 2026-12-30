import { Router } from 'express';
import {
  authenticate,
  requireOrganization,
  requirePermissions,
} from '../../middleware/authMiddleware';
import { validateRequest } from '../../middleware/validateRequest';
import {
  analytics,
  classAndBatch,
  daily,
  detailed,
  exportReport,
  summary,
} from './reports.controller';
import {
  attendanceSummaryQuerySchema,
  detailedReportQuerySchema,
  exportReportQuerySchema,
} from './reports.schema';

const reportsRouter = Router();

reportsRouter.use(authenticate, requireOrganization, requirePermissions('reports:read'));

reportsRouter.get(
  '/summary',
  validateRequest({ query: attendanceSummaryQuerySchema }),
  summary
);

reportsRouter.get(
  '/daily',
  validateRequest({ query: attendanceSummaryQuerySchema }),
  daily
);

reportsRouter.get(
  '/class-batch',
  validateRequest({ query: attendanceSummaryQuerySchema }),
  classAndBatch
);

reportsRouter.get(
  '/analytics',
  validateRequest({ query: attendanceSummaryQuerySchema }),
  analytics
);

reportsRouter.get(
  '/detailed',
  validateRequest({ query: detailedReportQuerySchema }),
  detailed
);

reportsRouter.get(
  '/export',
  validateRequest({ query: exportReportQuerySchema }),
  exportReport
);

export { reportsRouter };
