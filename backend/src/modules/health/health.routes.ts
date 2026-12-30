import { Router } from 'express';
import { validateRequest } from '../../middleware/validateRequest';
import { checkHealth } from './health.controller';
import { healthQuerySchema } from './health.schema';

const healthRouter = Router();

/**
 * @openapi
 * /health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Check API and database health
 *     description: Returns service uptime, environment metadata, and PostgreSQL connectivity status.
 *     parameters:
 *       - in: query
 *         name: deep
 *         schema:
 *           type: string
 *           enum: ['true', 'false']
 *           default: 'true'
 *         description: When 'true', verifies PostgreSQL connectivity via SELECT 1.
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 *       503:
 *         description: Service is degraded (database unreachable)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 */
healthRouter.get('/', validateRequest({ query: healthQuerySchema }), checkHealth);

export { healthRouter };
