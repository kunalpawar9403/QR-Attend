import { env } from '../config/env';

type LogLevel = 'error' | 'warn' | 'info' | 'debug';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const shouldLog = (level: LogLevel): boolean =>
  LEVEL_PRIORITY[level] <= LEVEL_PRIORITY[env.LOG_LEVEL];

const formatLog = (level: LogLevel, message: string, meta?: Record<string, unknown>): string => {
  const entry = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    message,
    ...(meta ? { meta } : {}),
  };
  return JSON.stringify(entry);
};

export const logger = {
  error(message: string, meta?: Record<string, unknown>): void {
    if (shouldLog('error')) console.error(formatLog('error', message, meta));
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    if (shouldLog('warn')) console.warn(formatLog('warn', message, meta));
  },
  info(message: string, meta?: Record<string, unknown>): void {
    if (shouldLog('info')) console.info(formatLog('info', message, meta));
  },
  debug(message: string, meta?: Record<string, unknown>): void {
    if (shouldLog('debug')) console.debug(formatLog('debug', message, meta));
  },
};
