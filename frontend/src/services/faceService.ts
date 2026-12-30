import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginatedResponse } from '@/types/api';
import type {
  FaceConsentRecord,
  FaceEnrollmentRecord,
  FaceEnrollmentStatusResponse,
  FaceSystemHealth,
  FaceVerificationAttemptItem,
  ValidateQrForFaceResponse,
  VerifyFaceAttendanceResponse,
} from '@/types/face';

export const faceService = {
  getEnrollmentStatus(): Promise<ApiSuccessResponse<FaceEnrollmentStatusResponse>> {
    return apiClient.get('/face/enrollment/status');
  },

  startEnrollment(payload: {
    consentVersion?: string;
    accepted: true;
    isMinor: boolean;
    guardianName?: string;
    guardianEmail?: string;
  }): Promise<
    ApiSuccessResponse<{ consent: FaceConsentRecord; enrollment: FaceEnrollmentRecord }>
  > {
    return apiClient.post('/face/enrollment/start', payload);
  },

  completeEnrollment(payload: {
    samplesBase64: string[];
  }): Promise<ApiSuccessResponse<FaceEnrollmentRecord>> {
    return apiClient.post('/face/enrollment/complete', payload);
  },

  revokeEnrollment(payload: {
    userId?: string;
    reason?: string;
  }): Promise<ApiSuccessResponse<FaceEnrollmentRecord>> {
    return apiClient.post('/face/enrollment/revoke', payload);
  },

  withdrawConsent(): Promise<
    ApiSuccessResponse<{ withdrawnAt: string; biometricTemplatesDeleted: boolean }>
  > {
    return apiClient.post('/face/consent/withdraw', {});
  },

  validateQrForFace(payload: {
    token: string;
    latitude?: number;
    longitude?: number;
    subjectType?: 'EMPLOYEE' | 'STUDENT';
  }): Promise<ApiSuccessResponse<ValidateQrForFaceResponse>> {
    return apiClient.post('/face/qr/validate', payload);
  },

  verifyFaceAttendance(payload: {
    verificationSessionId: string;
    nonce: string;
    submittedChallengeNonce: string;
    framesBase64: string[];
    subjectType?: 'EMPLOYEE' | 'STUDENT';
  }): Promise<ApiSuccessResponse<VerifyFaceAttendanceResponse>> {
    return apiClient.post('/face/verify', payload);
  },

  getHistory(params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<PaginatedResponse<FaceVerificationAttemptItem>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    const qs = query.toString();
    return apiClient.get(`/face/history${qs ? `?${qs}` : ''}`);
  },

  listEnrollments(params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<PaginatedResponse<FaceEnrollmentRecord>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    const qs = query.toString();
    return apiClient.get(`/face/enrollments${qs ? `?${qs}` : ''}`);
  },

  getSystemHealth(): Promise<ApiSuccessResponse<FaceSystemHealth>> {
    return apiClient.get('/face/health');
  },
};
