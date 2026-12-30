import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginatedResponse } from '@/types/api';
import type {
  MembershipUserItem,
  PlatformOrganization,
  RegistrationRequestItem,
  RoleItem,
} from '@/types/domain';

export const organizationService = {
  listPlatformOrganizations(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<PlatformOrganization>>('/organizations/platform', {
      params,
    });
  },

  listRoles() {
    return apiClient.get<ApiSuccessResponse<RoleItem[]>>('/organizations/roles');
  },

  listUsers(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<MembershipUserItem>>('/users', { params });
  },

  createUser(body: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    roleId: string;
  }) {
    return apiClient.post<ApiSuccessResponse<MembershipUserItem>>('/users', body);
  },

  updateUser(
    userId: string,
    body: {
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      roleId?: string;
      status?: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
    }
  ) {
    return apiClient.patch<ApiSuccessResponse<MembershipUserItem>>(`/users/${userId}`, body);
  },

  activateUser(userId: string) {
    return apiClient.patch<ApiSuccessResponse<unknown>>(`/users/${userId}/activate`);
  },

  suspendUser(userId: string, reason?: string) {
    return apiClient.patch<ApiSuccessResponse<unknown>>(`/users/${userId}/suspend`, { reason });
  },

  removeUser(userId: string) {
    return apiClient.delete<void>(`/users/${userId}`);
  },

  listRegistrations(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<RegistrationRequestItem>>('/users/registrations', {
      params,
    });
  },

  approveRegistration(
    id: string,
    body?: { code?: string; designation?: string }
  ) {
    return apiClient.post<ApiSuccessResponse<RegistrationRequestItem>>(
      `/users/registrations/${id}/approve`,
      body ?? {}
    );
  },

  rejectRegistration(id: string, reason?: string) {
    return apiClient.post<ApiSuccessResponse<RegistrationRequestItem>>(
      `/users/registrations/${id}/reject`,
      { reason }
    );
  },
};
