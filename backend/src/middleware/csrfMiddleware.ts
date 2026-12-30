import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { generateSecureToken } from '../utils/security';

export const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export function issueCsrfCookie(res: Response): string {
  const token = generateSecureToken(24);
  const isSecure = env.COOKIE_SECURE ?? env.NODE_ENV === 'production';

  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Readable by frontend JS to echo in X-CSRF-Token header
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return token;
}

export function verifyCsrfToken(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    next(new AppError('Invalid or missing CSRF token', 403, 'CSRF_INVALID'));
    return;
  }

  next();
}
