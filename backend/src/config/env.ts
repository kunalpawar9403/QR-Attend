import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_PREFIX: z.string().min(1).default('/api/v1'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('15m'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_REFRESH_EXPIRES_IN: z.string().min(1).default('7d'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(14).default(10),
  PASSWORD_RESET_EXPIRES_MINUTES: z.coerce.number().int().min(5).max(1440).default(60),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_FROM: z.string().optional(),
  FCM_SERVER_KEY: z.string().optional(),
  FACE_TEMPLATE_ENCRYPTION_KEY: z.string().optional(),
  FACE_ENCRYPTION_KEY_VERSION: z.string().min(1).default('v1'),
  FACE_SERVICE_URL: z.string().url().optional(),
  FACE_SERVICE_API_KEY: z.string().optional(),
  FACE_MODEL_VERSION: z.string().min(1).default('arcface-r100-v1'),
  FACE_SIMILARITY_THRESHOLD: z.coerce.number().min(0.1).max(0.99).default(0.68),
  FACE_PAD_MODE: z.enum(['INTERNAL_SERVICE', 'LIMITED_PROTOTYPE']).default('LIMITED_PROTOTYPE'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
