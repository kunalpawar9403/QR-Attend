import { apiClient } from './apiClient';
import type { ApiSuccessResponse, HealthData } from '@/types/api';

export const healthService = {
  getStatus(deep = true): Promise<ApiSuccessResponse<HealthData>> {
    return apiClient.get<ApiSuccessResponse<HealthData>>('/health', {
      params: { deep },
    });
  },
};
