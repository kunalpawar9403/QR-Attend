import { apiClient } from './apiClient';
import type { ApiSuccessResponse } from '@/types/api';
import type {
  AuthSessionResponse,
  CreateOrganizationPayload,
  ForgotPasswordPayload,
  JoinOrganizationPayload,
  JoinOrganizationResponse,
  LoginPayload,
  OrganizationSummary,
  RegisterPayload,
  ResetPasswordPayload,
} from '@/types/auth';

export const authService = {
  register(payload: RegisterPayload): Promise<ApiSuccessResponse<AuthSessionResponse>> {
    return apiClient.post('/auth/register', payload, { skipAuthRefresh: true });
  },

  joinOrganization(
    payload: JoinOrganizationPayload
  ): Promise<ApiSuccessResponse<JoinOrganizationResponse>> {
    return apiClient.post('/auth/join', payload, { skipAuthRefresh: true });
  },

  login(payload: LoginPayload): Promise<ApiSuccessResponse<AuthSessionResponse>> {
    return apiClient.post('/auth/login', payload, { skipAuthRefresh: true });
  },

  refresh(): Promise<ApiSuccessResponse<AuthSessionResponse>> {
    return apiClient.post('/auth/refresh', undefined, { skipAuthRefresh: true });
  },

  logout(): Promise<ApiSuccessResponse<{ message: string }>> {
    return apiClient.post('/auth/logout', undefined, { skipAuthRefresh: true });
  },

  forgotPassword(
    payload: ForgotPasswordPayload
  ): Promise<ApiSuccessResponse<{ message: string; devResetToken?: string }>> {
    return apiClient.post('/auth/forgot-password', payload, { skipAuthRefresh: true });
  },

  resetPassword(
    payload: ResetPasswordPayload
  ): Promise<ApiSuccessResponse<{ message: string }>> {
    return apiClient.post('/auth/reset-password', payload, { skipAuthRefresh: true });
  },

  switchOrganization(
    organizationId: string
  ): Promise<
    ApiSuccessResponse<{
      activeOrganizationId: string;
      organization: OrganizationSummary;
      role: { id: string; name: string };
      permissions: string[];
      accessToken: string;
    }>
  > {
    return apiClient.post('/auth/switch-organization', { organizationId });
  },

  createOrganization(
    payload: CreateOrganizationPayload
  ): Promise<ApiSuccessResponse<OrganizationSummary>> {
    return apiClient.post('/organizations', payload);
  },
};
