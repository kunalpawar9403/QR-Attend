import { env } from '../../config/env';
import { prisma } from '../../config/prisma';

export interface HealthStatus {
  status: 'healthy' | 'degraded';
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    status: 'connected' | 'disconnected' | 'skipped';
    latencyMs: number | null;
  };
}

export const getHealthStatus = async (checkDb: boolean): Promise<HealthStatus> => {
  let dbStatus: 'connected' | 'disconnected' | 'skipped' = 'skipped';
  let latencyMs: number | null = null;

  if (checkDb) {
    const start = process.hrtime.bigint();
    try {
      await prisma.$queryRaw`SELECT 1`;
      latencyMs = Number((Number(process.hrtime.bigint() - start) / 1_000_000).toFixed(2));
      dbStatus = 'connected';
    } catch {
      dbStatus = 'disconnected';
    }
  }

  const isHealthy = !checkDb || dbStatus === 'connected';

  return {
    status: isHealthy ? 'healthy' : 'degraded',
    service: 'qr-attend-backend',
    version: '1.0.0',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Number(process.uptime().toFixed(2)),
    database: {
      status: dbStatus,
      latencyMs,
    },
  };
};
