import { Request, Response } from 'express';
import { env } from '../../config/env';
import { CSRF_COOKIE_NAME, issueCsrfCookie } from '../../middleware/csrfMiddleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendSuccess } from '../../utils/response';
import type {
  ForgotPasswordInput,
  JoinOrganizationInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  SwitchOrganizationInput,
} from './auth.schema';
import {
  getCurrentUserProfile,
  joinOrganizationRequest,
  loginUser,
  registerUserAndOrg,
  requestPasswordReset,
  resetUserPassword,
  revokeRefreshToken,
  rotateRefreshToken,
  switchUserOrganization,
} from './auth.service';

export const REFRESH_COOKIE_NAME = 'qr_attend_refresh';

function setAuthCookies(res: Response, refreshToken: string): void {
  const isSecure = env.COOKIE_SECURE ?? env.NODE_ENV === 'production';

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: `${env.API_PREFIX}/auth`,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  issueCsrfCookie(res);
}

function clearAuthCookies(res: Response): void {
  const isSecure = env.COOKIE_SECURE ?? env.NODE_ENV === 'production';
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: `${env.API_PREFIX}/auth`,
  });
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: '/',
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerUserAndOrg(req.body as RegisterInput, {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  setAuthCookies(res, result.refreshToken);
  const { refreshToken: _omit, ...publicResult } = result;
  sendCreated(res, publicResult);
});

export const join = asyncHandler(async (req: Request, res: Response) => {
  const result = await joinOrganizationRequest(req.body as JoinOrganizationInput, {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });
  sendCreated(res, result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body as LoginInput, {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  setAuthCookies(res, result.refreshToken);
  const { refreshToken: _omit, ...publicResult } = result;
  sendSuccess(res, publicResult);
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const result = await rotateRefreshToken(rawToken, {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  setAuthCookies(res, result.refreshToken);
  const { refreshToken: _omit, ...publicResult } = result;
  sendSuccess(res, publicResult);
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await revokeRefreshToken(rawToken);
  clearAuthCookies(res);
  sendSuccess(res, { message: 'Logged out successfully' });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await requestPasswordReset(req.body as ForgotPasswordInput);
  sendSuccess(res, result);
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await resetUserPassword(req.body as ResetPasswordInput);
  sendSuccess(res, result);
});

export const switchOrganization = asyncHandler(async (req: Request, res: Response) => {
  const { organizationId } = req.body as SwitchOrganizationInput;
  const result = await switchUserOrganization(req.auth!.userId, organizationId);
  sendSuccess(res, result);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const profile = await getCurrentUserProfile(req.auth!.userId);
  sendSuccess(res, profile);
});
