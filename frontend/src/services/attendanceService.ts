import { apiClient, getAccessToken, getActiveOrganizationId } from './apiClient';
import type { ApiSuccessResponse, PaginatedResponse } from '@/types/api';
import type {
  AttendanceCorrection,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogItem,
  ClassBatchReport,
  DailyReportRow,
  DashboardAnalytics,
  FlatReportRow,
  QrChallengeItem,
  QrCodeItem,
  SubjectType,
  SummaryReport,
  TodayAttendanceStatus,
} from '@/types/domain';

export const attendanceService = {
  getTodayStatus() {
    return apiClient.get<ApiSuccessResponse<TodayAttendanceStatus>>('/attendance/today-status');
  },

  list(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<AttendanceRecord>>('/attendance', { params });
  },

  recordManual(body: {
    userId: string;
    subjectType: SubjectType;
    attendanceDate: string;
    locationId?: string;
    shiftId?: string;
    status: AttendanceStatus;
    source?: 'MANUAL' | 'QR_SCAN' | 'CORRECTION';
    notes?: string;
  }) {
    return apiClient.post<ApiSuccessResponse<AttendanceRecord>>('/attendance', body);
  },

  checkIn(body: { shiftId?: string; locationId?: string; notes?: string }) {
    return apiClient.post<ApiSuccessResponse<AttendanceRecord>>('/attendance/check-in', body);
  },

  checkOut(body: { attendanceRecordId?: string; shiftId?: string; breakMinutes?: number; notes?: string }) {
    return apiClient.post<ApiSuccessResponse<AttendanceRecord>>('/attendance/check-out', body);
  },

  flagMissingCheckOuts() {
    return apiClient.post<ApiSuccessResponse<{ flaggedCount: number }>>(
      '/attendance/flag-missing-checkouts'
    );
  },

  bulkSession(body: {
    attendanceDate: string;
    scheduleId?: string;
    classId?: string;
    batchId?: string;
    subjectType?: SubjectType;
    entries: Array<{ userId: string; status: AttendanceStatus; notes?: string }>;
  }) {
    return apiClient.post<ApiSuccessResponse<{ processedCount: number }>>(
      '/attendance/bulk-session',
      body
    );
  },

  updateStatus(id: string, body: { status: AttendanceStatus; notes?: string }) {
    return apiClient.patch<ApiSuccessResponse<AttendanceRecord>>(
      `/attendance/${id}/status`,
      body
    );
  },

  listAuditLogs(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<AuditLogItem>>('/attendance/audit', { params });
  },

  listCorrections(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<AttendanceCorrection>>('/attendance/corrections', {
      params,
    });
  },

  requestCorrection(body: {
    attendanceRecordId: string;
    requestedStatus?: AttendanceStatus;
    reason: string;
  }) {
    return apiClient.post<ApiSuccessResponse<AttendanceCorrection>>(
      '/attendance/corrections',
      body
    );
  },

  reviewCorrection(id: string, body: { status: 'APPROVED' | 'REJECTED'; reviewNote?: string }) {
    return apiClient.patch<ApiSuccessResponse<AttendanceCorrection>>(
      `/attendance/corrections/${id}/review`,
      body
    );
  },

  // QR Management
  listQrCodes(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<QrCodeItem>>('/qr', { params });
  },

  createQrCode(body: {
    label: string;
    type: 'STATIC_LOCATION' | 'DYNAMIC_SESSION' | 'CHECK_IN_OUT';
    locationId?: string;
    scheduleId?: string;
    expiresAt?: string;
  }) {
    return apiClient.post<ApiSuccessResponse<QrCodeItem>>('/qr', body);
  },

  updateQrCode(id: string, body: { label?: string; isActive?: boolean; expiresAt?: string }) {
    return apiClient.patch<ApiSuccessResponse<QrCodeItem>>(`/qr/${id}`, body);
  },

  deleteQrCode(id: string) {
    return apiClient.delete<void>(`/qr/${id}`);
  },

  createQrChallenge(qrCodeId: string, ttlSeconds = 45) {
    return apiClient.post<ApiSuccessResponse<QrChallengeItem>>('/qr/challenges', {
      qrCodeId,
      ttlSeconds,
    });
  },

  revokeQrCode(id: string) {
    return apiClient.post<ApiSuccessResponse<QrCodeItem>>(`/qr/${id}/revoke`);
  },

  regenerateQrCode(id: string) {
    return apiClient.post<ApiSuccessResponse<QrCodeItem>>(`/qr/${id}/regenerate`);
  },

  verifyQrScan(body: {
    token: string;
    subjectType?: SubjectType;
    latitude?: number;
    longitude?: number;
  }) {
    return apiClient.post<ApiSuccessResponse<AttendanceRecord>>('/qr/verify', body);
  },

  // Reports
  getSummaryReport(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<ApiSuccessResponse<SummaryReport>>('/reports/summary', { params });
  },

  getDailyReport(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<ApiSuccessResponse<DailyReportRow[]>>('/reports/daily', { params });
  },

  getClassBatchReport(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<ApiSuccessResponse<ClassBatchReport>>('/reports/class-batch', { params });
  },

  getAnalytics(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<ApiSuccessResponse<DashboardAnalytics>>('/reports/analytics', { params });
  },

  getDetailedReport(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<FlatReportRow>>('/reports/detailed', { params });
  },

  async downloadExport(params: {
    format: 'csv' | 'xlsx' | 'pdf';
    reportType: string;
    fromDate?: string;
    toDate?: string;
    subjectType?: string;
  }) {
    const base =
      import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
    const url = new URL(`${base.replace(/\/+$/, '')}/reports/export`);
    Object.entries(params).forEach(([k, v]) => {
      if (v) url.searchParams.set(k, v);
    });

    const token = getAccessToken();
    const orgId = getActiveOrganizationId();

    const response = await fetch(url.toString(), {
      credentials: 'include',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(orgId ? { 'x-organization-id': orgId } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Export failed (${response.status})`);
    }

    const blob = await response.blob();
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `qr-attend-${params.reportType}.${params.format}`;
    a.click();
    URL.revokeObjectURL(downloadUrl);
  },
};
