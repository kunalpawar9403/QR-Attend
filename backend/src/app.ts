import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Application } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { requestLogger } from './middleware/requestLogger';
import { sanitizeInput } from './middleware/sanitizeInput';
import { v1Router } from './routes/v1';

export const createApp = (): Application => {
  const app = express();

  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  // Security & CORS
  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    })
  );

  // Body parsing, cookies & input sanitization
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(sanitizeInput);

  // Request logging
  app.use(requestLogger);

  // Versioned API routes
  app.use(env.API_PREFIX, v1Router);

  // 404 & Centralized error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
