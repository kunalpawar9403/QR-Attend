import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { buildPaginationMeta, getPaginationArgs } from '../../utils/pagination';
import type {
  AttendanceSummaryQuery,
  DetailedReportQuery,
  ExportReportQuery,
} from './reports.schema';

const MAX_EXPORT_ROWS = 5000;

function formatDateInTimezone(date: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export async function getAttendanceSummaryReport(
  organizationId: string,
  query: AttendanceSummaryQuery
) {
  const where: Prisma.AttendanceRecordWhereInput = {
    organizationId,
    ...(query.subjectType ? { subjectType: query.subjectType } : {}),
    ...(query.classId ? { classId: query.classId } : {}),
    ...(query.batchId ? { batchId: query.batchId } : {}),
    ...(query.fromDate || query.toDate
      ? {
          attendanceDate: {
            ...(query.fromDate ? { gte: query.fromDate } : {}),
            ...(query.toDate ? { lte: query.toDate } : {}),
          },
        }
      : {}),
  };

  const [statusCounts, totalEmployees, totalStudents, pendingLeaves] =
    await prisma.$transaction([
      prisma.attendanceRecord.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
        orderBy: { status: 'asc' },
      }),
      prisma.employee.count({ where: { organizationId, deletedAt: null, isActive: true } }),
      prisma.student.count({ where: { organizationId, deletedAt: null, isActive: true } }),
      prisma.leaveRequest.count({
        where: { organizationId, deletedAt: null, status: 'PENDING' },
      }),
    ]);

  return {
    attendanceByStatus: statusCounts.map((row) => ({
      status: row.status,
      count: typeof row._count === 'object' && row._count ? row._count._all ?? 0 : 0,
    })),
    totals: {
      activeEmployees: totalEmployees,
      activeStudents: totalStudents,
      pendingLeaveRequests: pendingLeaves,
    },
  };
}

export async function getDailyAttendanceReport(
  organizationId: string,
  query: AttendanceSummaryQuery
) {
  const where: Prisma.AttendanceRecordWhereInput = {
    organizationId,
    ...(query.subjectType ? { subjectType: query.subjectType } : {}),
    ...(query.fromDate || query.toDate
      ? {
          attendanceDate: {
            ...(query.fromDate ? { gte: query.fromDate } : {}),
            ...(query.toDate ? { lte: query.toDate } : {}),
          },
        }
      : {}),
  };

  const rows = await prisma.attendanceRecord.groupBy({
    by: ['attendanceDate', 'status'],
    where,
    _count: { _all: true },
    orderBy: { attendanceDate: 'asc' },
  });

  const byDate = new Map<
    string,
    { date: string; PRESENT: number; LATE: number; ABSENT: number; HALF_DAY: number; EXCUSED: number }
  >();

  for (const row of rows) {
    const dateKey = row.attendanceDate.toISOString().slice(0, 10);
    const entry = byDate.get(dateKey) ?? {
      date: dateKey,
      PRESENT: 0,
      LATE: 0,
      ABSENT: 0,
      HALF_DAY: 0,
      EXCUSED: 0,
    };
    const count = typeof row._count === 'object' && row._count ? row._count._all ?? 0 : 0;
    entry[row.status] = count;
    byDate.set(dateKey, entry);
  }

  return Array.from(byDate.values());
}

export async function getClassAndBatchReport(
  organizationId: string,
  query: AttendanceSummaryQuery
) {
  const dateFilter =
    query.fromDate || query.toDate
      ? {
          attendanceDate: {
            ...(query.fromDate ? { gte: query.fromDate } : {}),
            ...(query.toDate ? { lte: query.toDate } : {}),
          },
        }
      : {};

  const [classes, batches, records] = await prisma.$transaction([
    prisma.class.findMany({
      where: { organizationId, deletedAt: null },
      select: { id: true, name: true, code: true },
    }),
    prisma.batch.findMany({
      where: { organizationId, deletedAt: null },
      select: { id: true, name: true, code: true, classId: true },
    }),
    prisma.attendanceRecord.findMany({
      where: {
        organizationId,
        ...dateFilter,
        OR: [{ classId: { not: null } }, { batchId: { not: null } }],
      },
      select: { classId: true, batchId: true, status: true },
    }),
  ]);

  const summarize = (
    groupRecords: Array<{ status: string }>
  ): { total: number; presentOrLate: number; absent: number; percentage: number } => {
    const total = groupRecords.length;
    const presentOrLate = groupRecords.filter(
      (r) => r.status === 'PRESENT' || r.status === 'LATE'
    ).length;
    const absent = groupRecords.filter((r) => r.status === 'ABSENT').length;
    const percentage = total > 0 ? Math.round((presentOrLate / total) * 100) : 0;
    return { total, presentOrLate, absent, percentage };
  };

  return {
    classes: classes.map((c) => ({
      ...c,
      ...summarize(records.filter((r) => r.classId === c.id)),
    })),
    batches: batches.map((b) => ({
      ...b,
      ...summarize(records.filter((r) => r.batchId === b.id)),
    })),
  };
}

export async function getDashboardAnalytics(
  organizationId: string,
  query: AttendanceSummaryQuery
) {
  const org = await prisma.organization.findFirst({
    where: { id: organizationId, deletedAt: null },
    select: { timezone: true },
  });
  const timezone = org?.timezone ?? 'UTC';

  const dateFilter =
    query.fromDate || query.toDate
      ? {
          attendanceDate: {
            ...(query.fromDate ? { gte: query.fromDate } : {}),
            ...(query.toDate ? { lte: query.toDate } : {}),
          },
        }
      : {};

  const [records, departments, employees, classBatch] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: {
        organizationId,
        ...(query.subjectType ? { subjectType: query.subjectType } : {}),
        ...dateFilter,
      },
      select: {
        userId: true,
        attendanceDate: true,
        status: true,
        workedMinutes: true,
        overtimeMinutes: true,
        lateMinutes: true,
      },
    }),
    prisma.department.findMany({
      where: { organizationId, deletedAt: null },
      select: { id: true, name: true, code: true },
    }),
    prisma.employee.findMany({
      where: { organizationId, deletedAt: null, departmentId: { not: null } },
      select: { userId: true, departmentId: true },
    }),
    getClassAndBatchReport(organizationId, query),
  ]);

  const present = records.filter((r) => r.status === 'PRESENT').length;
  const late = records.filter((r) => r.status === 'LATE').length;
  const absent = records.filter((r) => r.status === 'ABSENT').length;
  const halfDay = records.filter((r) => r.status === 'HALF_DAY').length;
  const excused = records.filter((r) => r.status === 'EXCUSED').length;
  const total = records.length;
  const overallPercentage =
    total > 0 ? Math.round(((present + late) / total) * 100) : 0;

  // Monthly trends grouped in organization timezone
  const monthlyMap = new Map<
    string,
    { month: string; PRESENT: number; LATE: number; ABSENT: number; percentage: number }
  >();
  for (const r of records) {
    const monthKey = formatDateInTimezone(r.attendanceDate, timezone).slice(0, 7);
    const cur = monthlyMap.get(monthKey) ?? {
      month: monthKey,
      PRESENT: 0,
      LATE: 0,
      ABSENT: 0,
      percentage: 0,
    };
    if (r.status === 'PRESENT') cur.PRESENT += 1;
    if (r.status === 'LATE') cur.LATE += 1;
    if (r.status === 'ABSENT') cur.ABSENT += 1;
    monthlyMap.set(monthKey, cur);
  }
  const monthlyTrends = Array.from(monthlyMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => {
      const mTotal = m.PRESENT + m.LATE + m.ABSENT;
      return {
        ...m,
        percentage: mTotal > 0 ? Math.round(((m.PRESENT + m.LATE) / mTotal) * 100) : 0,
      };
    });

  // Department comparisons
  const userDeptMap = new Map<string, string>();
  for (const emp of employees) {
    if (emp.departmentId) userDeptMap.set(emp.userId, emp.departmentId);
  }

  const departmentComparisons = departments.map((dept) => {
    const deptRecords = records.filter((r) => userDeptMap.get(r.userId) === dept.id);
    const dTotal = deptRecords.length;
    const dPresentOrLate = deptRecords.filter(
      (r) => r.status === 'PRESENT' || r.status === 'LATE'
    ).length;
    const dAbsent = deptRecords.filter((r) => r.status === 'ABSENT').length;
    return {
      id: dept.id,
      name: dept.name,
      code: dept.code,
      total: dTotal,
      presentOrLate: dPresentOrLate,
      absent: dAbsent,
      percentage: dTotal > 0 ? Math.round((dPresentOrLate / dTotal) * 100) : 0,
    };
  });

  return {
    timezone,
    overallPercentage,
    presentVsAbsent: { present, late, absent, halfDay, excused, total },
    monthlyTrends,
    departmentComparisons,
    classComparisons: classBatch.classes,
    batchComparisons: classBatch.batches,
  };
}

function buildAttendanceWhere(
  organizationId: string,
  query: Pick<
    DetailedReportQuery,
    'reportType' | 'fromDate' | 'toDate' | 'subjectType' | 'classId' | 'batchId'
  >,
  deptUserIds?: string[]
): Prisma.AttendanceRecordWhereInput {
  return {
    organizationId,
    ...(query.subjectType ? { subjectType: query.subjectType } : {}),
    ...(query.classId ? { classId: query.classId } : {}),
    ...(query.batchId ? { batchId: query.batchId } : {}),
    ...(deptUserIds ? { userId: { in: deptUserIds } } : {}),
    ...(query.reportType === 'employee' ? { subjectType: 'EMPLOYEE' } : {}),
    ...(query.reportType === 'student' ? { subjectType: 'STUDENT' } : {}),
    ...(query.reportType === 'late' ? { status: 'LATE' } : {}),
    ...(query.reportType === 'absence' ? { status: 'ABSENT' } : {}),
    ...(query.reportType === 'overtime' ? { overtimeMinutes: { gt: 0 } } : {}),
    ...(query.reportType === 'working_hours' ? { workedMinutes: { gt: 0 } } : {}),
    ...(query.fromDate || query.toDate
      ? {
          attendanceDate: {
            ...(query.fromDate ? { gte: query.fromDate } : {}),
            ...(query.toDate ? { lte: query.toDate } : {}),
          },
        }
      : {}),
  };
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

export async function getDetailedReport(
  organizationId: string,
  query: DetailedReportQuery
) {
  const org = await prisma.organization.findFirst({
    where: { id: organizationId, deletedAt: null },
    select: { timezone: true },
  });
  const timezone = org?.timezone ?? 'UTC';
  const { skip, take } = getPaginationArgs(query.page, query.limit);

  if (query.reportType === 'leave') {
    const where: Prisma.LeaveRequestWhereInput = {
      organizationId,
      deletedAt: null,
      ...(query.fromDate ? { startDate: { gte: query.fromDate } } : {}),
      ...(query.toDate ? { endDate: { lte: query.toDate } } : {}),
    };
    const [items, total] = await prisma.$transaction([
      prisma.leaveRequest.findMany({
        where,
        skip,
        take,
        orderBy: { startDate: 'desc' },
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      }),
      prisma.leaveRequest.count({ where }),
    ]);

    const rows: FlatReportRow[] = items.map((l) => ({
      date: `${l.startDate.toISOString().slice(0, 10)} → ${l.endDate.toISOString().slice(0, 10)}`,
      person: `${l.user.firstName} ${l.user.lastName}`,
      email: l.user.email,
      subjectType: l.leaveType,
      status: l.status,
      workedMinutes: 0,
      overtimeMinutes: 0,
      lateMinutes: 0,
      details: l.reason,
    }));

    return {
      timezone,
      items: rows,
      pagination: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  let deptUserIds: string[] | undefined;
  if (query.departmentId) {
    const emps = await prisma.employee.findMany({
      where: { organizationId, departmentId: query.departmentId, deletedAt: null },
      select: { userId: true },
    });
    deptUserIds = emps.map((e) => e.userId);
  }

  const where = buildAttendanceWhere(organizationId, query, deptUserIds);
  const [items, total] = await prisma.$transaction([
    prisma.attendanceRecord.findMany({
      where,
      skip,
      take,
      orderBy: { attendanceDate: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        class: { select: { name: true } },
        batch: { select: { name: true } },
      },
    }),
    prisma.attendanceRecord.count({ where }),
  ]);

  const rows: FlatReportRow[] = items.map((r) => ({
    date: formatDateInTimezone(r.attendanceDate, timezone),
    person: `${r.user.firstName} ${r.user.lastName}`,
    email: r.user.email,
    subjectType: r.subjectType,
    status: r.status,
    workedMinutes: r.workedMinutes,
    overtimeMinutes: r.overtimeMinutes,
    lateMinutes: r.lateMinutes,
    details: [r.class?.name, r.batch?.name, r.notes].filter(Boolean).join(' • ') || '—',
  }));

  return {
    timezone,
    items: rows,
    pagination: buildPaginationMeta(query.page, query.limit, total),
  };
}

function escapeCsv(val: string | number): string {
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportReportBuffer(
  organizationId: string,
  query: ExportReportQuery
): Promise<{ buffer: Buffer; contentType: string; filename: string }> {
  const result = await getDetailedReport(organizationId, {
    ...query,
    page: 1,
    limit: MAX_EXPORT_ROWS,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  const rows = result.items;
  const stamp = new Date().toISOString().slice(0, 10);
  const baseName = `qr-attend-${query.reportType}-${stamp}`;

  if (query.format === 'csv') {
    const headers = [
      'Date',
      'Person',
      'Email',
      'Type',
      'Status',
      'Worked (min)',
      'Overtime (min)',
      'Late (min)',
      'Details',
    ];
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          escapeCsv(r.date),
          escapeCsv(r.person),
          escapeCsv(r.email),
          escapeCsv(r.subjectType),
          escapeCsv(r.status),
          r.workedMinutes,
          r.overtimeMinutes,
          r.lateMinutes,
          escapeCsv(r.details),
        ].join(',')
      ),
    ];
    return {
      buffer: Buffer.from(lines.join('\n'), 'utf-8'),
      contentType: 'text/csv; charset=utf-8',
      filename: `${baseName}.csv`,
    };
  }

  if (query.format === 'xlsx') {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(query.reportType.toUpperCase());
    sheet.columns = [
      { header: 'Date', key: 'date', width: 18 },
      { header: 'Person', key: 'person', width: 24 },
      { header: 'Email', key: 'email', width: 28 },
      { header: 'Type', key: 'subjectType', width: 14 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Worked (min)', key: 'workedMinutes', width: 14 },
      { header: 'Overtime (min)', key: 'overtimeMinutes', width: 15 },
      { header: 'Late (min)', key: 'lateMinutes', width: 12 },
      { header: 'Details', key: 'details', width: 32 },
    ];
    sheet.getRow(1).font = { bold: true };
    sheet.addRows(rows);
    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      contentType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `${baseName}.xlsx`,
    };
  }

  // PDF generation via PDFKit
  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(16).fillColor('#14213D').text(`QR Attend — ${query.reportType.toUpperCase()} Report`);
    doc
      .fontSize(10)
      .fillColor('#475569')
      .text(`Generated: ${new Date().toISOString()} | Timezone: ${result.timezone} | Rows: ${rows.length}`);
    doc.moveDown();

    rows.slice(0, 500).forEach((r, idx) => {
      doc
        .fontSize(9)
        .fillColor('#14213D')
        .text(
          `${idx + 1}. [${r.date}] ${r.person} (${r.subjectType}) — ${r.status} | Worked: ${r.workedMinutes}m | OT: ${r.overtimeMinutes}m | Late: ${r.lateMinutes}m`
        );
    });

    if (rows.length > 500) {
      doc.moveDown().fontSize(9).text(`... truncated ${rows.length - 500} additional rows. Use CSV/Excel for full ${MAX_EXPORT_ROWS}-row export.`);
    }

    doc.end();
  });

  return {
    buffer: pdfBuffer,
    contentType: 'application/pdf',
    filename: `${baseName}.pdf`,
  };
}
