import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'QR Attend API',
      version: '1.0.0',
      description:
        'Multi-tenant QR Attendance Management SaaS REST API (Stage 2: Database & Backend)',
      contact: {
        name: 'QR Attend Engineering',
      },
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}${env.API_PREFIX}`,
        description: 'Local development server',
      },
    ],
    tags: [
      { name: 'Health', description: 'Service and database health-check endpoints' },
      { name: 'Auth', description: 'Authentication and session management' },
      { name: 'Organizations', description: 'Multi-tenant organization management' },
      { name: 'Users', description: 'User directory and membership management' },
      { name: 'Employees', description: 'Employee profiles' },
      { name: 'Students', description: 'Student profiles' },
      { name: 'Parents', description: 'Parent profiles and student links' },
      { name: 'Departments', description: 'Department management' },
      { name: 'Classes', description: 'Class management' },
      { name: 'Batches', description: 'Batch management' },
      { name: 'Attendance', description: 'Attendance records and corrections' },
      { name: 'QR', description: 'QR code generation and challenge verification' },
      { name: 'Reports', description: 'Attendance summaries and analytics' },
      { name: 'Leave', description: 'Leave requests and approvals' },
      { name: 'Settings', description: 'Organization settings, locations, shifts, holidays' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        OrganizationHeader: {
          type: 'apiKey',
          in: 'header',
          name: 'x-organization-id',
          description: 'Active organization UUID for multi-tenant scoping',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', example: 'VALIDATION_ERROR' },
                message: { type: 'string', example: 'Request validation failed' },
                details: { type: 'object', nullable: true },
              },
            },
          },
        },
        PaginationMeta: {
          type: 'object',
          properties: {
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 20 },
            total: { type: 'integer', example: 100 },
            totalPages: { type: 'integer', example: 5 },
          },
        },
        HealthResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                status: { type: 'string', enum: ['healthy', 'degraded'], example: 'healthy' },
                service: { type: 'string', example: 'qr-attend-backend' },
                version: { type: 'string', example: '1.0.0' },
                environment: { type: 'string', example: 'development' },
                timestamp: { type: 'string', format: 'date-time' },
                uptimeSeconds: { type: 'number', example: 42.5 },
                database: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', enum: ['connected', 'disconnected', 'skipped'] },
                    latencyMs: { type: 'number', nullable: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  apis: ['./src/modules/**/*.routes.ts', './src/routes/**/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
