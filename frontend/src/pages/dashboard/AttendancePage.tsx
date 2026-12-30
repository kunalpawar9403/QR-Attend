import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  ClipboardCheck,
  FileSearch,
  History,
  LogIn,
  LogOut,
  Plus,
  Users,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataTable,
  Input,
  Modal,
  PageHeader,
  Select,
  type Column,
} from '@/components/ui';
import { isCorporateOrg } from '@/config/organizationModules';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { academicService } from '@/services/academicService';
import { attendanceService } from '@/services/attendanceService';
import { operationsService } from '@/services/operationsService';
import type {
  AttendanceCorrection,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogItem,
  BatchItem,
  ClassItem,
  EmployeeItem,
  ScheduleItem,
  ShiftItem,
  StudentItem,
  SubjectType,
} from '@/types/domain';

type AttendanceTab =
  | 'daily'
  | 'calendar'
  | 'employees'
  | 'students'
  | 'class_batch'
  | 'corrections'
  | 'audit';

const STATUS_BADGE: Record<AttendanceStatus, 'teal' | 'amber' | 'navy' | 'blue' | 'neutral'> = {
  PRESENT: 'teal',
  LATE: 'amber',
  ABSENT: 'navy',
  HALF_DAY: 'blue',
  EXCUSED: 'neutral',
};

export function AttendancePage() {
  const { showToast } = useToast();
  const { hasPermission, activeMembership } = useAuth();
  const canReview = hasPermission('attendance:review');
  const isCorporate = isCorporateOrg(activeMembership?.organization.type);

  const [tab, setTab] = useState<AttendanceTab>('daily');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [corrections, setCorrections] = useState<AttendanceCorrection[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [shifts, setShifts] = useState<ShiftItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dateFilter, setDateFilter] = useState(new Date().toISOString().slice(0, 10));
  const [monthFilter, setMonthFilter] = useState(new Date().toISOString().slice(0, 7));
  const [selectedUserId, setSelectedUserId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Office Check-In / Check-Out state
  const [officeShiftId, setOfficeShiftId] = useState('');
  const [breakMinutes, setBreakMinutes] = useState('60');

  // Bulk Class / Batch / Lecture attendance state
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().slice(0, 10));
  const [bulkClassId, setBulkClassId] = useState('');
  const [bulkBatchId, setBulkBatchId] = useState('');
  const [bulkScheduleId, setBulkScheduleId] = useState('');
  const [bulkStatuses, setBulkStatuses] = useState<Record<string, AttendanceStatus>>({});

  // Manual attendance modal
  const [manualOpen, setManualOpen] = useState(false);
  const [manualUserId, setManualUserId] = useState('');
  const [manualSubjectType, setManualSubjectType] = useState<SubjectType>(
    isCorporate ? 'EMPLOYEE' : 'STUDENT'
  );
  const [manualDate, setManualDate] = useState(new Date().toISOString().slice(0, 10));
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>('PRESENT');
  const [manualNotes, setManualNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Correction & Admin Status modals
  const [correctionTarget, setCorrectionTarget] = useState<AttendanceRecord | null>(null);
  const [correctionStatus, setCorrectionStatus] = useState<AttendanceStatus>('PRESENT');
  const [correctionReason, setCorrectionReason] = useState('');
  const [statusTarget, setStatusTarget] = useState<AttendanceRecord | null>(null);
  const [adminStatus, setAdminStatus] = useState<AttendanceStatus>('PRESENT');

  useEffect(() => {
    void (async () => {
      try {
        if (isCorporate) {
          const [empRes, shiftRes] = await Promise.all([
            academicService.listEmployees({ limit: 100 }),
            operationsService.listShifts({ limit: 50 }),
          ]);
          setEmployees(empRes.data);
          setShifts(shiftRes.data);
        } else {
          const [stuRes, clsRes, batchRes, schedRes] = await Promise.all([
            academicService.listStudents({ limit: 100 }),
            academicService.listClasses({ limit: 100 }),
            academicService.listBatches({ limit: 100 }),
            operationsService.listSchedules({ limit: 100 }),
          ]);
          setStudents(stuRes.data);
          setClasses(clsRes.data);
          setBatches(batchRes.data);
          setSchedules(schedRes.data);
        }
      } catch {
        // Non-blocking lookup
      }
    })();
  }, [isCorporate]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'corrections') {
        const res = await attendanceService.listCorrections({ page, limit: 15 });
        setCorrections(res.data);
        setTotalPages(res.meta.pagination.totalPages);
        setTotalItems(res.meta.pagination.total);
      } else if (tab === 'audit') {
        const res = await attendanceService.listAuditLogs({ page, limit: 20 });
        setAuditLogs(res.data);
        setTotalPages(res.meta.pagination.totalPages);
        setTotalItems(res.meta.pagination.total);
      } else if (tab === 'calendar') {
        const [year, month] = monthFilter.split('-').map(Number);
        const fromDate = `${monthFilter}-01`;
        const lastDay = new Date(year, month, 0).getDate();
        const toDate = `${monthFilter}-${String(lastDay).padStart(2, '0')}`;
        const res = await attendanceService.list({
          fromDate,
          toDate,
          limit: 100,
          ...(selectedUserId ? { userId: selectedUserId } : {}),
        });
        setRecords(res.data);
      } else if (tab !== 'class_batch') {
        const params: Record<string, string | number | undefined> = {
          page,
          limit: 15,
          ...(statusFilter ? { status: statusFilter } : {}),
        };
        if (tab === 'daily' && dateFilter) {
          params.fromDate = dateFilter;
          params.toDate = dateFilter;
        }
        if (tab === 'employees') {
          params.subjectType = 'EMPLOYEE';
          if (selectedUserId) params.userId = selectedUserId;
        }
        if (tab === 'students') {
          params.subjectType = 'STUDENT';
          if (selectedUserId) params.userId = selectedUserId;
        }
        const res = await attendanceService.list(params);
        setRecords(res.data);
        setTotalPages(res.meta.pagination.totalPages);
        setTotalItems(res.meta.pagination.total);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  }, [tab, page, dateFilter, monthFilter, selectedUserId, statusFilter]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleOfficeCheckIn = async () => {
    try {
      await attendanceService.checkIn({
        ...(officeShiftId ? { shiftId: officeShiftId } : {}),
      });
      showToast('success', 'Checked in successfully');
      await fetchData();
    } catch (err) {
      showToast('error', 'Check-in failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleOfficeCheckOut = async () => {
    try {
      await attendanceService.checkOut({
        ...(officeShiftId ? { shiftId: officeShiftId } : {}),
        breakMinutes: Number(breakMinutes) || 0,
      });
      showToast('success', 'Checked out successfully');
      await fetchData();
    } catch (err) {
      showToast('error', 'Check-out failed', err instanceof Error ? err.message : undefined);
    }
  };

  const filteredStudentsForBulk = useMemo(() => {
    return students.filter((s) => {
      if (bulkClassId && s.classId !== bulkClassId) return false;
      if (bulkBatchId && s.batchId !== bulkBatchId) return false;
      return true;
    });
  }, [students, bulkClassId, bulkBatchId]);

  const handleBulkSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (filteredStudentsForBulk.length === 0) return;
    setSubmitting(true);
    try {
      const entries = filteredStudentsForBulk.map((s) => ({
        userId: s.userId,
        status: bulkStatuses[s.userId] ?? 'PRESENT',
      }));
      await attendanceService.bulkSession({
        attendanceDate: bulkDate,
        ...(bulkClassId ? { classId: bulkClassId } : {}),
        ...(bulkBatchId ? { batchId: bulkBatchId } : {}),
        ...(bulkScheduleId ? { scheduleId: bulkScheduleId } : {}),
        subjectType: 'STUDENT',
        entries,
      });
      showToast('success', `Recorded attendance for ${entries.length} student(s)`);
      setTab('students');
      await fetchData();
    } catch (err) {
      showToast('error', 'Bulk submission failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordManual = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await attendanceService.recordManual({
        userId: manualUserId,
        subjectType: manualSubjectType,
        attendanceDate: manualDate,
        status: manualStatus,
        source: 'MANUAL',
        notes: manualNotes || undefined,
      });
      showToast('success', 'Attendance recorded');
      setManualOpen(false);
      await fetchData();
    } catch (err) {
      showToast('error', 'Failed to record', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCorrection = async (e: FormEvent) => {
    e.preventDefault();
    if (!correctionTarget) return;
    setSubmitting(true);
    try {
      await attendanceService.requestCorrection({
        attendanceRecordId: correctionTarget.id,
        requestedStatus: correctionStatus,
        reason: correctionReason,
      });
      showToast('success', 'Correction request submitted');
      setCorrectionTarget(null);
      setCorrectionReason('');
      await fetchData();
    } catch (err) {
      showToast('error', 'Submission failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewCorrection = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await attendanceService.reviewCorrection(id, { status });
      showToast('success', `Correction ${status.toLowerCase()}`);
      await fetchData();
    } catch (err) {
      showToast('error', 'Review failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleAdminStatusUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!statusTarget) return;
    setSubmitting(true);
    try {
      await attendanceService.updateStatus(statusTarget.id, { status: adminStatus });
      showToast('success', 'Attendance status updated');
      setStatusTarget(null);
      await fetchData();
    } catch (err) {
      showToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const calendarDays = useMemo(() => {
    const [year, month] = monthFilter.split('-').map(Number);
    const totalDays = new Date(year, month, 0).getDate();
    return Array.from({ length: totalDays }, (_, i) => {
      const dayStr = `${monthFilter}-${String(i + 1).padStart(2, '0')}`;
      const dayRecords = records.filter((r) => r.attendanceDate.slice(0, 10) === dayStr);
      return { day: i + 1, date: dayStr, count: dayRecords.length };
    });
  }, [monthFilter, records]);

  const recordColumns: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Date', render: (r) => r.attendanceDate.slice(0, 10) },
    {
      key: 'user',
      header: 'Person',
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-navy">
            {r.user ? `${r.user.firstName} ${r.user.lastName}` : r.userId}
          </p>
          <p className="text-xs text-slate-500">
            {r.subjectType}
            {r.class ? ` • ${r.class.name}` : ''}
            {r.batch ? ` / ${r.batch.name}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={STATUS_BADGE[r.status]}>{r.status}</Badge>
          {r.isMissingCheckOut && <Badge variant="amber">Missing Out</Badge>}
        </div>
      ),
    },
    {
      key: 'times',
      header: 'In / Out',
      render: (r) => (
        <span className="text-xs text-slate-600">
          {r.checkInAt ? new Date(r.checkInAt).toLocaleTimeString() : '—'} →{' '}
          {r.checkOutAt ? new Date(r.checkOutAt).toLocaleTimeString() : '—'}
        </span>
      ),
    },
    {
      key: 'hours',
      header: 'Worked / OT / Late',
      render: (r) => (
        <span className="text-xs text-slate-600">
          {Math.floor((r.workedMinutes ?? 0) / 60)}h {(r.workedMinutes ?? 0) % 60}m
          {(r.overtimeMinutes ?? 0) > 0 ? ` (+${r.overtimeMinutes}m OT)` : ''}
          {(r.lateMinutes ?? 0) > 0 ? ` • ${r.lateMinutes}m late` : ''}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCorrectionTarget(r);
              setCorrectionStatus(r.status);
              setCorrectionReason('');
            }}
          >
            Correct
          </Button>
          {canReview && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatusTarget(r);
                setAdminStatus(r.status);
              }}
            >
              Status
            </Button>
          )}
        </div>
      ),
    },
  ];

  const correctionColumns: Column<AttendanceCorrection>[] = [
    {
      key: 'user',
      header: 'Requested By',
      render: (c) =>
        c.requestedBy ? `${c.requestedBy.firstName} ${c.requestedBy.lastName}` : 'Member',
    },
    {
      key: 'date',
      header: 'Record Date',
      render: (c) => c.attendanceRecord?.attendanceDate.slice(0, 10) ?? '—',
    },
    {
      key: 'requestedStatus',
      header: 'Requested Status',
      render: (c) =>
        c.requestedStatus ? (
          <Badge variant={STATUS_BADGE[c.requestedStatus]}>{c.requestedStatus}</Badge>
        ) : (
          '—'
        ),
    },
    { key: 'reason', header: 'Reason', render: (c) => c.reason },
    {
      key: 'status',
      header: 'Approval',
      render: (c) => (
        <Badge
          variant={
            c.status === 'APPROVED' ? 'teal' : c.status === 'REJECTED' ? 'amber' : 'blue'
          }
        >
          {c.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) =>
        canReview && c.status === 'PENDING' ? (
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleReviewCorrection(c.id, 'APPROVED')}
            >
              <Check className="h-4 w-4 text-brand-teal" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleReviewCorrection(c.id, 'REJECTED')}
            >
              <X className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        ) : (
          '—'
        ),
    },
  ];

  const auditColumns: Column<AuditLogItem>[] = [
    {
      key: 'time',
      header: 'Timestamp',
      render: (a) => new Date(a.createdAt).toLocaleString(),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (a) =>
        a.actorUser ? `${a.actorUser.firstName} ${a.actorUser.lastName}` : 'System',
    },
    { key: 'action', header: 'Action', render: (a) => <Badge variant="navy">{a.action}</Badge> },
    { key: 'entity', header: 'Entity', render: (a) => a.entityType },
  ];

  const tabs: { id: AttendanceTab; label: string; icon: typeof Calendar }[] = [
    { id: 'daily', label: 'Daily Table', icon: ClipboardCheck },
    { id: 'calendar', label: 'Monthly Calendar', icon: Calendar },
    ...(isCorporate
      ? [{ id: 'employees' as const, label: 'Employee History', icon: History }]
      : [
          { id: 'students' as const, label: 'Student History', icon: History },
          { id: 'class_batch' as const, label: 'Class / Batch / Lecture', icon: Users },
        ]),
    { id: 'corrections', label: 'Corrections', icon: Check },
    ...(canReview ? [{ id: 'audit' as const, label: 'Audit History', icon: FileSearch }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        description="Office check-in/out, school & coaching batch marking, corrections, and audit history."
        actions={
          <Button
            onClick={() => {
              setManualUserId(employees[0]?.userId ?? students[0]?.userId ?? '');
              setManualOpen(true);
            }}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Record Manual
          </Button>
        }
      />

      {/* Office Self Check-In / Check-Out Bar (Corporate only) */}
      {isCorporate && (
        <Card padding="sm">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <Select
                label="Shift (optional)"
                value={officeShiftId}
                onChange={(e) => setOfficeShiftId(e.target.value)}
                placeholder="Default Shift"
                options={shifts.map((s) => ({
                  label: `${s.name} (${s.startTime}-${s.endTime})`,
                  value: s.id,
                }))}
                className="w-56"
              />
              <div className="w-32">
                <Input
                  label="Break (min)"
                  type="number"
                  min={0}
                  max={240}
                  value={breakMinutes}
                  onChange={(e) => setBreakMinutes(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => void handleOfficeCheckIn()}
                leftIcon={<LogIn className="h-4 w-4" />}
              >
                Office Check-In
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleOfficeCheckOut()}
                leftIcon={<LogOut className="h-4 w-4" />}
              >
                Office Check-Out
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-2 border-b border-surface-border pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <Button
              key={t.id}
              variant={tab === t.id ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => {
                setTab(t.id);
                setPage(1);
                setSelectedUserId('');
              }}
              leftIcon={<Icon className="h-3.5 w-3.5" />}
            >
              {t.label}
            </Button>
          );
        })}
      </div>

      {tab === 'class_batch' ? (
        <Card>
          <CardHeader
            title="Class / Batch / Lecture Attendance"
            description="Mark attendance for an entire class, coaching batch, or timetable session."
          />
          <form onSubmit={(e) => void handleBulkSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <Input
                label="Date"
                type="date"
                value={bulkDate}
                onChange={(e) => setBulkDate(e.target.value)}
                required
              />
              <Select
                label="Class"
                value={bulkClassId}
                onChange={(e) => setBulkClassId(e.target.value)}
                placeholder="All Classes"
                options={classes.map((c) => ({ label: c.name, value: c.id }))}
              />
              <Select
                label="Batch"
                value={bulkBatchId}
                onChange={(e) => setBulkBatchId(e.target.value)}
                placeholder="All Batches"
                options={batches.map((b) => ({ label: b.name, value: b.id }))}
              />
              <Select
                label="Lecture / Timetable"
                value={bulkScheduleId}
                onChange={(e) => setBulkScheduleId(e.target.value)}
                placeholder="General Daily"
                options={schedules.map((s) => ({ label: s.name, value: s.id }))}
              />
            </div>

            {filteredStudentsForBulk.length === 0 ? (
              <p className="rounded-control border border-dashed border-surface-border p-6 text-center text-sm text-slate-500">
                No students match the selected class/batch filters.
              </p>
            ) : (
              <div className="divide-y divide-surface-border rounded-control border border-surface-border">
                {filteredStudentsForBulk.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-brand-navy">
                        {s.user.firstName} {s.user.lastName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.studentCode} {s.class ? `• ${s.class.name}` : ''}
                      </p>
                    </div>
                    <Select
                      aria-label={`Status for ${s.user.firstName}`}
                      value={bulkStatuses[s.userId] ?? 'PRESENT'}
                      onChange={(e) =>
                        setBulkStatuses((prev) => ({
                          ...prev,
                          [s.userId]: e.target.value as AttendanceStatus,
                        }))
                      }
                      options={[
                        { label: 'Present', value: 'PRESENT' },
                        { label: 'Late', value: 'LATE' },
                        { label: 'Absent', value: 'ABSENT' },
                        { label: 'Excused', value: 'EXCUSED' },
                      ]}
                      className="w-36"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                isLoading={submitting}
                disabled={filteredStudentsForBulk.length === 0}
              >
                Save Session Attendance
              </Button>
            </div>
          </form>
        </Card>
      ) : tab === 'calendar' ? (
        <Card>
          <CardHeader
            title={`Monthly Calendar (${monthFilter})`}
            description="Actual recorded attendance entries per day."
            action={
              <input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="rounded-control border border-surface-border px-3 py-1.5 text-sm text-brand-navy"
              />
            }
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-7">
            {calendarDays.map((d) => (
              <div
                key={d.date}
                className="rounded-control border border-surface-border bg-surface-muted/50 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-navy">{d.day}</span>
                  {d.count > 0 && <Badge variant="teal">{d.count}</Badge>}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  {d.count > 0 ? `${d.count} record(s)` : 'No records'}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : tab === 'corrections' ? (
        <DataTable
          columns={correctionColumns}
          data={corrections}
          keyExtractor={(c) => c.id}
          isLoading={loading}
          error={error}
          onRetry={() => void fetchData()}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={setPage}
        />
      ) : tab === 'audit' ? (
        <DataTable
          columns={auditColumns}
          data={auditLogs}
          keyExtractor={(a) => a.id}
          isLoading={loading}
          error={error}
          onRetry={() => void fetchData()}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={setPage}
        />
      ) : (
        <DataTable
          columns={recordColumns}
          data={records}
          keyExtractor={(r) => r.id}
          isLoading={loading}
          error={error}
          onRetry={() => void fetchData()}
          filters={
            <div className="flex flex-wrap items-center gap-2">
              {tab === 'daily' && (
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-control border border-surface-border bg-brand-white px-3 py-2 text-sm text-brand-navy"
                />
              )}
              {tab === 'employees' && (
                <Select
                  aria-label="Filter by employee"
                  value={selectedUserId}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    setPage(1);
                  }}
                  placeholder="All Employees"
                  options={employees.map((emp) => ({
                    label: `${emp.user.firstName} ${emp.user.lastName} (${emp.employeeCode})`,
                    value: emp.userId,
                  }))}
                  className="w-56"
                />
              )}
              {tab === 'students' && (
                <Select
                  aria-label="Filter by student"
                  value={selectedUserId}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    setPage(1);
                  }}
                  placeholder="All Students"
                  options={students.map((stu) => ({
                    label: `${stu.user.firstName} ${stu.user.lastName} (${stu.studentCode})`,
                    value: stu.userId,
                  }))}
                  className="w-56"
                />
              )}
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="All Statuses"
                options={[
                  { label: 'Present', value: 'PRESENT' },
                  { label: 'Late', value: 'LATE' },
                  { label: 'Absent', value: 'ABSENT' },
                  { label: 'Half Day', value: 'HALF_DAY' },
                  { label: 'Excused', value: 'EXCUSED' },
                ]}
                className="w-40"
              />
            </div>
          }
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={setPage}
        />
      )}

      {/* Manual Attendance Modal */}
      <Modal
        isOpen={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Record Manual Attendance"
      >
        <form onSubmit={(e) => void handleRecordManual(e)} className="space-y-4">
          <Select
            label="Subject Type"
            value={manualSubjectType}
            onChange={(e) => setManualSubjectType(e.target.value as SubjectType)}
            options={[
              { label: 'Employee', value: 'EMPLOYEE' },
              { label: 'Student', value: 'STUDENT' },
            ]}
          />
          <Select
            label={manualSubjectType === 'EMPLOYEE' ? 'Employee' : 'Student'}
            value={manualUserId}
            onChange={(e) => setManualUserId(e.target.value)}
            options={(manualSubjectType === 'EMPLOYEE' ? employees : students).map((p) => ({
              label: `${p.user.firstName} ${p.user.lastName} (${p.user.email})`,
              value: p.userId,
            }))}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Date"
              type="date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              required
            />
            <Select
              label="Status"
              value={manualStatus}
              onChange={(e) => setManualStatus(e.target.value as AttendanceStatus)}
              options={[
                { label: 'Present', value: 'PRESENT' },
                { label: 'Late', value: 'LATE' },
                { label: 'Absent', value: 'ABSENT' },
                { label: 'Half Day', value: 'HALF_DAY' },
                { label: 'Excused', value: 'EXCUSED' },
              ]}
            />
          </div>
          <Input
            label="Notes"
            value={manualNotes}
            onChange={(e) => setManualNotes(e.target.value)}
            placeholder="Optional notes"
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Save Record
            </Button>
          </div>
        </form>
      </Modal>

      {/* Request Correction Modal */}
      <Modal
        isOpen={Boolean(correctionTarget)}
        onClose={() => setCorrectionTarget(null)}
        title="Request Attendance Correction"
      >
        <form onSubmit={(e) => void handleRequestCorrection(e)} className="space-y-4">
          <Select
            label="Requested Status"
            value={correctionStatus}
            onChange={(e) => setCorrectionStatus(e.target.value as AttendanceStatus)}
            options={[
              { label: 'Present', value: 'PRESENT' },
              { label: 'Late', value: 'LATE' },
              { label: 'Absent', value: 'ABSENT' },
              { label: 'Half Day', value: 'HALF_DAY' },
              { label: 'Excused', value: 'EXCUSED' },
            ]}
          />
          <Input
            label="Reason"
            value={correctionReason}
            onChange={(e) => setCorrectionReason(e.target.value)}
            placeholder="Explain why this record needs correction"
            required
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setCorrectionTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Admin Status Update Modal */}
      <Modal
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title="Update Attendance Status"
      >
        <form onSubmit={(e) => void handleAdminStatusUpdate(e)} className="space-y-4">
          <Select
            label="New Status"
            value={adminStatus}
            onChange={(e) => setAdminStatus(e.target.value as AttendanceStatus)}
            options={[
              { label: 'Present', value: 'PRESENT' },
              { label: 'Late', value: 'LATE' },
              { label: 'Absent', value: 'ABSENT' },
              { label: 'Half Day', value: 'HALF_DAY' },
              { label: 'Excused', value: 'EXCUSED' },
            ]}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setStatusTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Update Status
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
