import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataTable,
  PageHeader,
  Select,
  Skeleton,
  type Column,
} from '@/components/ui';
import { isCoachingOrg, isCorporateOrg } from '@/config/organizationModules';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { attendanceService } from '@/services/attendanceService';
import type {
  DailyReportRow,
  DashboardAnalytics,
  FlatReportRow,
} from '@/types/domain';

const PIE_COLORS: Record<string, string> = {
  present: '#14B8A6',
  late: '#F59E0B',
  absent: '#14213D',
  halfDay: '#2878D0',
  excused: '#64748B',
};

const REPORT_TYPE_OPTIONS = [
  { label: 'Daily Attendance', value: 'daily' },
  { label: 'Weekly Attendance', value: 'weekly' },
  { label: 'Monthly Attendance', value: 'monthly' },
  { label: 'Employee Attendance', value: 'employee' },
  { label: 'Student Attendance', value: 'student' },
  { label: 'Department Attendance', value: 'department' },
  { label: 'Class Attendance', value: 'class' },
  { label: 'Batch Attendance', value: 'batch' },
  { label: 'Late Arrivals', value: 'late' },
  { label: 'Absences', value: 'absence' },
  { label: 'Working Hours', value: 'working_hours' },
  { label: 'Overtime', value: 'overtime' },
  { label: 'Leave Report', value: 'leave' },
];

export function ReportsPage() {
  const { showToast } = useToast();
  const { activeMembership } = useAuth();
  const orgType = activeMembership?.organization.type;
  const isCorporate = isCorporateOrg(orgType);
  const isCoaching = isCoachingOrg(orgType);

  const visibleReportOptions = REPORT_TYPE_OPTIONS.filter((opt) => {
    if (isCorporate && ['student', 'class', 'batch'].includes(opt.value)) return false;
    if (!isCorporate && ['employee', 'working_hours', 'overtime'].includes(opt.value))
      return false;
    if (isCoaching && opt.value === 'department') return false;
    return true;
  });
  const [fromDate, setFromDate] = useState(
    new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [subjectType, setSubjectType] = useState('');
  const [reportType, setReportType] = useState('daily');

  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [daily, setDaily] = useState<DailyReportRow[]>([]);
  const [detailedRows, setDetailedRows] = useState<FlatReportRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const baseParams = {
        fromDate,
        toDate,
        ...(subjectType ? { subjectType } : {}),
      };
      const [analyticsRes, dailyRes, detailRes] = await Promise.all([
        attendanceService.getAnalytics(baseParams),
        attendanceService.getDailyReport(baseParams),
        attendanceService.getDetailedReport({
          ...baseParams,
          reportType,
          page,
          limit: 15,
        }),
      ]);
      setAnalytics(analyticsRes.data);
      setDaily(dailyRes.data);
      setDetailedRows(detailRes.data);
      setTotalPages(detailRes.meta.pagination.totalPages);
      setTotalItems(detailRes.meta.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, subjectType, reportType, page]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    setExporting(format);
    try {
      await attendanceService.downloadExport({
        format,
        reportType,
        fromDate,
        toDate,
        ...(subjectType ? { subjectType } : {}),
      });
      showToast('success', `Exported ${format.toUpperCase()} report`);
    } catch (err) {
      showToast('error', 'Export failed', err instanceof Error ? err.message : undefined);
    } finally {
      setExporting(null);
    }
  };

  const pieData = analytics
    ? [
        { name: 'Present', key: 'present', value: analytics.presentVsAbsent.present },
        { name: 'Late', key: 'late', value: analytics.presentVsAbsent.late },
        { name: 'Absent', key: 'absent', value: analytics.presentVsAbsent.absent },
        { name: 'Half Day', key: 'halfDay', value: analytics.presentVsAbsent.halfDay },
        { name: 'Excused', key: 'excused', value: analytics.presentVsAbsent.excused },
      ].filter((d) => d.value > 0)
    : [];

  const columns: Column<FlatReportRow>[] = [
    { key: 'date', header: 'Date', render: (r) => r.date },
    {
      key: 'person',
      header: 'Person',
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-navy">{r.person}</p>
          <p className="text-xs text-slate-500">{r.email}</p>
        </div>
      ),
    },
    { key: 'type', header: 'Type', render: (r) => <Badge variant="navy">{r.subjectType}</Badge> },
    { key: 'status', header: 'Status', render: (r) => <Badge variant="blue">{r.status}</Badge> },
    {
      key: 'worked',
      header: 'Worked / OT / Late',
      render: (r) => (
        <span className="text-xs text-slate-600">
          {r.workedMinutes}m / {r.overtimeMinutes}m / {r.lateMinutes}m
        </span>
      ),
    },
    { key: 'details', header: 'Details', render: (r) => r.details },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description={
          analytics
            ? `Timezone: ${analytics.timezone} • Overall Attendance: ${analytics.overallPercentage}%`
            : 'Analytics and bounded PDF, Excel, and CSV exports from live database records.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadReports()}
              isLoading={loading}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              isLoading={exporting === 'csv'}
              onClick={() => void handleExport('csv')}
              leftIcon={<Download className="h-4 w-4" />}
            >
              CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              isLoading={exporting === 'xlsx'}
              onClick={() => void handleExport('xlsx')}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Excel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={exporting === 'pdf'}
              onClick={() => void handleExport('pdf')}
              leftIcon={<Download className="h-4 w-4" />}
            >
              PDF
            </Button>
          </div>
        }
      />

      <Card padding="sm">
        <div className="flex flex-wrap items-end gap-4">
          <Select
            label="Report Type"
            value={reportType}
            onChange={(e) => {
              setReportType(e.target.value);
              setPage(1);
            }}
            options={visibleReportOptions}
            className="w-52"
          />
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="rounded-control border border-surface-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="rounded-control border border-surface-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <Select
            label="Subject"
            value={subjectType}
            onChange={(e) => {
              setSubjectType(e.target.value);
              setPage(1);
            }}
            placeholder="All Subjects"
            options={[
              { label: 'Employees', value: 'EMPLOYEE' },
              { label: 'Students', value: 'STUDENT' },
            ]}
            className="w-40"
          />
        </div>
      </Card>

      {error && (
        <Card className="border-red-200 bg-red-50 text-sm text-red-700">{error}</Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Daily Attendance Breakdown" />
          {loading ? (
            <Skeleton className="h-72 w-full" />
          ) : daily.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-control border border-dashed border-surface-border bg-surface-muted text-sm text-slate-500">
              No attendance data in the selected range.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="PRESENT" name="Present" fill="#14B8A6" />
                  <Bar dataKey="LATE" name="Late" fill="#F59E0B" />
                  <Bar dataKey="ABSENT" name="Absent" fill="#14213D" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Present vs Absent" />
          {loading ? (
            <Skeleton className="h-72 w-full" />
          ) : pieData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-control border border-dashed border-surface-border bg-surface-muted text-sm text-slate-500">
              No records to summarize.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                    {pieData.map((entry) => (
                      <Cell key={entry.key} fill={PIE_COLORS[entry.key] ?? '#2878D0'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Monthly Trends & Department Comparisons */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Monthly Attendance Trends (%)" />
          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : !analytics || analytics.monthlyTrends.length === 0 ? (
            <p className="text-sm text-slate-500">No monthly trend data yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="percentage" name="Attendance %" stroke="#2878D0" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {!isCoaching && (
          <Card>
            <CardHeader title="Department Comparisons" />
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : !analytics || analytics.departmentComparisons.length === 0 ? (
              <p className="text-sm text-slate-500">No department data yet.</p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.departmentComparisons}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="percentage" name="Attendance %" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        )}
      </div>

      {/* Paginated Detailed Report Table */}
      <DataTable
        columns={columns}
        data={detailedRows}
        keyExtractor={(r, ) => `${r.date}-${r.email}-${r.subjectType}-${r.status}`}
        isLoading={loading}
        error={error}
        onRetry={() => void loadReports()}
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />
    </div>
  );
}
