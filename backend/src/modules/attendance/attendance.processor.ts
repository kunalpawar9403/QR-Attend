import type { AttendanceStatus } from '@prisma/client';

export interface OrgBusinessRules {
  timezone: string;
  workingDays: number[]; // 0=Sun..6=Sat
  graceMinutes: number;
  lateThresholdMinutes: number;
  halfDayThresholdMinutes: number;
  standardWorkMinutes: number;
  defaultBreakMinutes: number;
  attendanceCutoffTime: string; // HH:MM
  requireCheckOut: boolean;
  allowMultipleShifts: boolean;
}

export function parseOrgBusinessRules(
  settings: unknown,
  timezone = 'UTC'
): OrgBusinessRules {
  const raw =
    settings && typeof settings === 'object'
      ? (settings as Record<string, unknown>)
      : {};

  return {
    timezone,
    workingDays: Array.isArray(raw.workingDays)
      ? (raw.workingDays as number[]).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      : [1, 2, 3, 4, 5],
    graceMinutes:
      typeof raw.graceMinutes === 'number' ? raw.graceMinutes : 15,
    lateThresholdMinutes:
      typeof raw.lateThresholdMinutes === 'number' ? raw.lateThresholdMinutes : 15,
    halfDayThresholdMinutes:
      typeof raw.halfDayThresholdMinutes === 'number' ? raw.halfDayThresholdMinutes : 240,
    standardWorkMinutes:
      typeof raw.standardWorkMinutes === 'number' ? raw.standardWorkMinutes : 480,
    defaultBreakMinutes:
      typeof raw.defaultBreakMinutes === 'number' ? raw.defaultBreakMinutes : 60,
    attendanceCutoffTime:
      typeof raw.attendanceCutoffTime === 'string' ? raw.attendanceCutoffTime : '23:59',
    requireCheckOut:
      typeof raw.requireCheckOut === 'boolean' ? raw.requireCheckOut : true,
    allowMultipleShifts:
      typeof raw.allowMultipleShifts === 'boolean' ? raw.allowMultipleShifts : true,
  };
}

export function getLocalTimeParts(date: Date, timezone: string): {
  dayOfWeek: number;
  minutesSinceMidnight: number;
  utcDateOnly: Date;
} {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const year = Number(get('year'));
  const month = Number(get('month'));
  const day = Number(get('day'));
  const hour = Number(get('hour')) % 24;
  const minute = Number(get('minute'));

  return {
    dayOfWeek: weekdayMap[get('weekday')] ?? date.getUTCDay(),
    minutesSinceMidnight: hour * 60 + minute,
    utcDateOnly: new Date(Date.UTC(year, month - 1, day)),
  };
}

export function timeStringToMinutes(timeStr: string): number {
  const [hh, mm] = timeStr.split(':').map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

export function evaluateCheckInStatus(params: {
  checkInAt: Date;
  shiftStartTime?: string | null;
  graceMinutes: number;
  timezone: string;
}): { status: AttendanceStatus; lateMinutes: number } {
  if (!params.shiftStartTime) {
    return { status: 'PRESENT', lateMinutes: 0 };
  }

  const { minutesSinceMidnight } = getLocalTimeParts(
    params.checkInAt,
    params.timezone
  );
  const shiftStartMinutes = timeStringToMinutes(params.shiftStartTime);
  const delta = minutesSinceMidnight - shiftStartMinutes;

  if (delta > params.graceMinutes) {
    return { status: 'LATE', lateMinutes: delta };
  }
  return { status: 'PRESENT', lateMinutes: 0 };
}

export function evaluateCheckOutMetrics(params: {
  checkInAt: Date;
  checkOutAt: Date;
  breakMinutes: number;
  halfDayThresholdMinutes: number;
  standardWorkMinutes: number;
  currentStatus: AttendanceStatus;
}): {
  workedMinutes: number;
  overtimeMinutes: number;
  status: AttendanceStatus;
} {
  const rawMinutes = Math.max(
    0,
    Math.floor((params.checkOutAt.getTime() - params.checkInAt.getTime()) / 60000)
  );
  const workedMinutes = Math.max(0, rawMinutes - Math.max(0, params.breakMinutes));
  const overtimeMinutes = Math.max(0, workedMinutes - params.standardWorkMinutes);

  let status = params.currentStatus;
  if (
    workedMinutes < params.halfDayThresholdMinutes &&
    (status === 'PRESENT' || status === 'LATE')
  ) {
    status = 'HALF_DAY';
  }

  return { workedMinutes, overtimeMinutes, status };
}
