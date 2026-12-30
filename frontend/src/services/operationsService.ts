import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginatedResponse } from '@/types/api';
import type {
  HolidayItem,
  LeaveRequestItem,
  LocationItem,
  NotificationItem,
  ScheduleItem,
  ShiftItem,
} from '@/types/domain';

export const operationsService = {
  // Leave
  listLeave(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<LeaveRequestItem>>('/leave', { params });
  },
  createLeave(body: { leaveType: string; startDate: string; endDate: string; reason: string }) {
    return apiClient.post<ApiSuccessResponse<LeaveRequestItem>>('/leave', body);
  },
  reviewLeave(id: string, body: { status: 'APPROVED' | 'REJECTED'; reviewNote?: string }) {
    return apiClient.patch<ApiSuccessResponse<LeaveRequestItem>>(`/leave/${id}/review`, body);
  },
  cancelLeave(id: string) {
    return apiClient.patch<ApiSuccessResponse<LeaveRequestItem>>(`/leave/${id}/cancel`);
  },

  // Settings & Locations
  getOrgSettings() {
    return apiClient.get<
      ApiSuccessResponse<{
        id: string;
        name: string;
        slug: string;
        joinCode?: string | null;
        type: string;
        timezone: string;
        settings: Record<string, unknown>;
        subscription?: { plan: string; status: string; maxUsers: number; maxLocations: number } | null;
      }>
    >('/settings');
  },
  updateOrgSettings(body: { timezone?: string; settings?: Record<string, unknown> }) {
    return apiClient.patch<ApiSuccessResponse<unknown>>('/settings', body);
  },

  listLocations(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<LocationItem>>('/settings/locations', { params });
  },
  createLocation(body: { name: string; code: string; address?: string; radiusMeters?: number }) {
    return apiClient.post<ApiSuccessResponse<LocationItem>>('/settings/locations', body);
  },
  deleteLocation(id: string) {
    return apiClient.delete<void>(`/settings/locations/${id}`);
  },

  // Shifts
  listShifts(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<ShiftItem>>('/settings/shifts', { params });
  },
  createShift(body: { name: string; startTime: string; endTime: string; graceMinutes?: number }) {
    return apiClient.post<ApiSuccessResponse<ShiftItem>>('/settings/shifts', body);
  },
  updateShift(id: string, body: { name?: string; startTime?: string; endTime?: string; graceMinutes?: number; isActive?: boolean }) {
    return apiClient.patch<ApiSuccessResponse<ShiftItem>>(`/settings/shifts/${id}`, body);
  },
  deleteShift(id: string) {
    return apiClient.delete<void>(`/settings/shifts/${id}`);
  },

  // Schedules (Timetable)
  listSchedules(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<ScheduleItem>>('/settings/schedules', { params });
  },
  createSchedule(body: {
    name: string;
    departmentId?: string;
    classId?: string;
    batchId?: string;
    locationId?: string;
    shiftId?: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }) {
    return apiClient.post<ApiSuccessResponse<ScheduleItem>>('/settings/schedules', body);
  },
  deleteSchedule(id: string) {
    return apiClient.delete<void>(`/settings/schedules/${id}`);
  },

  // Holidays
  listHolidays(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<HolidayItem>>('/settings/holidays', { params });
  },
  createHoliday(body: { name: string; date: string; isRecurring?: boolean; description?: string }) {
    return apiClient.post<ApiSuccessResponse<HolidayItem>>('/settings/holidays', body);
  },
  deleteHoliday(id: string) {
    return apiClient.delete<void>(`/settings/holidays/${id}`);
  },

  // Notifications
  listNotifications(params?: Record<string, string | number | boolean | undefined>) {
    return apiClient.get<PaginatedResponse<NotificationItem>>('/settings/notifications', {
      params,
    });
  },
  markNotificationRead(id: string) {
    return apiClient.patch<ApiSuccessResponse<NotificationItem>>(
      `/settings/notifications/${id}/read`
    );
  },
};
