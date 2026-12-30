import type { OrganizationType } from './auth';

export interface RoleItem {
  id: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
}

export interface PlatformOrganization {
  id: string;
  name: string;
  slug: string;
  type: OrganizationType;
  timezone: string;
  isActive: boolean;
  createdAt: string;
  subscription?: { plan: string; status: string; maxUsers: number } | null;
  _count?: { memberships: number; employees: number; students: number };
}

export interface MembershipUserItem {
  id: string;
  organizationId: string;
  userId: string;
  roleId: string;
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  joinedAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    isActive: boolean;
    lastLoginAt?: string | null;
  };
  role: { id: string; name: string };
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  _count?: { employees: number; classes: number };
}

export interface ClassItem {
  id: string;
  departmentId?: string | null;
  name: string;
  code: string;
  academicYear?: string | null;
  isActive: boolean;
  department?: { id: string; name: string; code: string } | null;
  _count?: { batches: number; students: number };
}

export interface BatchItem {
  id: string;
  classId: string;
  name: string;
  code: string;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
  class?: { id: string; name: string; code: string };
  _count?: { students: number };
}

export interface EmployeeItem {
  id: string;
  userId: string;
  departmentId?: string | null;
  shiftId?: string | null;
  employeeCode: string;
  designation?: string | null;
  hireDate?: string | null;
  isActive: boolean;
  user: { id: string; email: string; firstName: string; lastName: string };
  department?: { id: string; name: string; code: string } | null;
  shift?: { id: string; name: string; startTime: string; endTime: string } | null;
}

export interface StudentItem {
  id: string;
  userId: string;
  classId?: string | null;
  batchId?: string | null;
  studentCode: string;
  rollNumber?: string | null;
  enrollmentDate?: string | null;
  isActive: boolean;
  user: { id: string; email: string; firstName: string; lastName: string };
  class?: { id: string; name: string; code: string } | null;
  batch?: { id: string; name: string; code: string } | null;
}

export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT' | 'HALF_DAY' | 'EXCUSED';
export type SubjectType = 'EMPLOYEE' | 'STUDENT';

export interface AttendanceRecord {
  id: string;
  userId: string;
  subjectType: SubjectType;
  attendanceDate: string;
  sessionKey: string;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  workedMinutes?: number;
  overtimeMinutes?: number;
  breakMinutes?: number;
  lateMinutes?: number;
  isMissingCheckOut?: boolean;
  status: AttendanceStatus;
  source: 'QR_SCAN' | 'MANUAL' | 'CORRECTION';
  notes?: string | null;
  user?: { id: string; email: string; firstName: string; lastName: string };
  location?: { id: string; name: string; code: string } | null;
  shift?: { id: string; name: string; startTime?: string; endTime?: string } | null;
  class?: { id: string; name: string; code: string } | null;
  batch?: { id: string; name: string; code: string } | null;
  schedule?: { id: string; name: string } | null;
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  createdAt: string;
  payload: Record<string, unknown>;
  actorUser?: { id: string; email: string; firstName: string; lastName: string } | null;
}

export interface ClassBatchReportRow {
  id: string;
  name: string;
  code: string;
  total: number;
  presentOrLate: number;
  absent: number;
  percentage: number;
}

export interface ClassBatchReport {
  classes: ClassBatchReportRow[];
  batches: ClassBatchReportRow[];
}

export interface DashboardAnalytics {
  timezone: string;
  overallPercentage: number;
  presentVsAbsent: {
    present: number;
    late: number;
    absent: number;
    halfDay: number;
    excused: number;
    total: number;
  };
  monthlyTrends: Array<{
    month: string;
    PRESENT: number;
    LATE: number;
    ABSENT: number;
    percentage: number;
  }>;
  departmentComparisons: ClassBatchReportRow[];
  classComparisons: ClassBatchReportRow[];
  batchComparisons: ClassBatchReportRow[];
}

export interface FlatReportRow {
  date: string;
  person: string;
  email: string;
  subjectType: string;
  status: string;
  workedMinutes: number;
  overtimeMinutes: number;
  lateMinutes: number;
  details: string;
}

export interface RegistrationRequestItem {
  id: string;
  organizationId: string;
  userId: string;
  requestedSubjectType: SubjectType;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    createdAt: string;
  };
  reviewedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
}

export interface TodayAttendanceStatus {
  state: 'NONE' | 'CHECKED_IN' | 'CHECKED_OUT';
  attendanceDate: string;
  record: AttendanceRecord | null;
  policy: {
    timezone: string;
    requireCheckOut: boolean;
    allowMultipleShifts: boolean;
    defaultBreakMinutes: number;
  };
}

export interface AttendanceCorrection {
  id: string;
  attendanceRecordId: string;
  requestedCheckIn?: string | null;
  requestedCheckOut?: string | null;
  requestedStatus?: AttendanceStatus | null;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote?: string | null;
  createdAt: string;
  attendanceRecord?: {
    id: string;
    attendanceDate: string;
    status: AttendanceStatus;
  };
  requestedBy?: { id: string; email: string; firstName: string; lastName: string };
}

export interface QrCodeItem {
  id: string;
  label: string;
  token: string;
  type: 'STATIC_LOCATION' | 'DYNAMIC_SESSION' | 'CHECK_IN_OUT';
  locationId?: string | null;
  scheduleId?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
  createdAt: string;
  location?: { id: string; name: string; code: string } | null;
  schedule?: { id: string; name: string } | null;
}

export interface QrChallengeItem {
  id: string;
  qrCodeId: string;
  challengeToken: string;
  nonce: string;
  status: 'PENDING' | 'VERIFIED' | 'EXPIRED' | 'REVOKED';
  expiresAt: string;
}

export interface LocationItem {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  radiusMeters: number;
  isActive: boolean;
}

export interface ShiftItem {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  isActive: boolean;
}

export interface ScheduleItem {
  id: string;
  name: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
  department?: { id: string; name: string } | null;
  class?: { id: string; name: string } | null;
  batch?: { id: string; name: string } | null;
  location?: { id: string; name: string } | null;
  shift?: { id: string; name: string } | null;
}

export interface HolidayItem {
  id: string;
  name: string;
  date: string;
  isRecurring: boolean;
  description?: string | null;
}

export interface LeaveRequestItem {
  id: string;
  userId: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  reviewNote?: string | null;
  createdAt: string;
  user?: { id: string; email: string; firstName: string; lastName: string };
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  channel: 'IN_APP' | 'EMAIL';
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface SummaryReport {
  attendanceByStatus: Array<{ status: AttendanceStatus; count: number }>;
  totals: {
    activeEmployees: number;
    activeStudents: number;
    pendingLeaveRequests: number;
  };
}

export interface DailyReportRow {
  date: string;
  PRESENT: number;
  LATE: number;
  ABSENT: number;
  HALF_DAY: number;
  EXCUSED: number;
}
