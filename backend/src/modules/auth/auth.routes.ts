import { Router } from 'express';
import { authenticate } from '../../middleware/authMiddleware';
import { verifyCsrfToken } from '../../middleware/csrfMiddleware';
import {
  loginRateLimiter,
  passwordResetRateLimiter,
  registerRateLimiter,
} from '../../middleware/rateLimit';
import { validateRequest } from '../../middleware/validateRequest';
import {
  forgotPassword,
  join,
  login,
  logout,
  me,
  refresh,
  register,
  resetPassword,
  switchOrganization,
} from './auth.controller';
import {
  forgotPasswordSchema,
  joinOrganizationSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  switchOrganizationSchema,
} from './auth.schema';

const authRouter = Router();

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new organization and owner account
 *     responses:
 *       201:
 *         description: Organization and owner created, HttpOnly refresh cookie issued
 */
authRouter.post(
  '/register',
  registerRateLimiter,
  validateRequest({ body: registerSchema }),
  register
);

/**
 * @openapi
 * /auth/join:
 *   post:
 *     tags: [Auth]
 *     summary: Submit a pending employee or student registration request to join an organization
 *     responses:
 *       201:
 *         description: Registration request created with PENDING status
 */
authRouter.post(
  '/join',
  registerRateLimiter,
  validateRequest({ body: joinOrganizationSchema }),
  join
);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Authenticate user and issue JWT access token + HttpOnly refresh cookie
 *     responses:
 *       200:
 *         description: Authenticated successfully
 */
authRouter.post('/login', loginRateLimiter, validateRequest({ body: loginSchema }), login);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Rotate refresh token cookie and issue a new access token
 *     responses:
 *       200:
 *         description: Token rotated successfully
 */
authRouter.post('/refresh', verifyCsrfToken, refresh);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Revoke refresh token and clear session cookies
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
authRouter.post('/logout', verifyCsrfToken, logout);

/**
 * @openapi
 * /auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Request a time-limited password reset token
 *     responses:
 *       200:
 *         description: Generic reset response
 */
authRouter.post(
  '/forgot-password',
  passwordResetRateLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPassword
);

/**
 * @openapi
 * /auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Reset password using a valid reset token
 *     responses:
 *       200:
 *         description: Password reset successfully
 */
authRouter.post(
  '/reset-password',
  passwordResetRateLimiter,
  validateRequest({ body: resetPasswordSchema }),
  resetPassword
);

authRouter.post(
  '/switch-organization',
  authenticate,
  validateRequest({ body: switchOrganizationSchema }),
  switchOrganization
);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current authenticated user profile
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User profile returned
 */
authRouter.get('/me', authenticate, me);

export { authRouter };
