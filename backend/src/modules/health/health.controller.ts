import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { HealthQuery } from './health.schema';
import { getHealthStatus } from './health.service';

export const checkHealth = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { deep } = req.query as unknown as HealthQuery;
  const checkDb = deep !== 'false';
  const health = await getHealthStatus(checkDb);

  const statusCode = health.status === 'healthy' ? 200 : 503;

  res.status(statusCode).json({
    success: health.status === 'healthy',
    data: health,
  });
});
