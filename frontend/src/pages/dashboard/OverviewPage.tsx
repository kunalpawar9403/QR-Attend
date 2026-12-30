import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  GraduationCap,
  LogIn,
  LogOut,
  Percent,
  RefreshCw,
  ScanLine,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, Card, CardHeader, PageHeader, Skeleton } from '@/components/ui';
import { isCorporateOrg } from '@/config/organizationModules';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { attendanceService } from '@/services/attendanceService';
import type { DailyReportRow, SummaryReport, TodayAttendanceStatus } from '@/types/domain';

export function OverviewPage() {
  const { activeMembership, hasPermission } = useAuth();
  const { showToast } = useToast();
  const canReadReports = hasPermission('reports:read');
  const [todaySummary, setTodaySummary] = useState<SummaryReport | null>(null);
  const [dailyRows, setDailyRows] = useState<DailyReportRow[]>([]);
  const [todayStatus, setTodayStatus] = useState<TodayAttendanceStatus | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    if (!canReadReports) {
      try {
        const res = await attendanceService.getTodayStatus();
        setTodayStatus(res.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load today status');
      } finally {
        setLoading(false);
      }
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const twoWeeksAgo = new Date(Date.now() - 13 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    try {
      const [summaryRes, dailyRes] = await Promise.all([
        attendanceService.getSummaryReport({ fromDate: today, toDate: today }),
        attendanceService.getDailyReport({ fromDate: twoWeeksAgo, toDate: today }),
      ]);
      setTodaySummary(summaryRes.data);
      setDailyRows(dailyRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  }, [canReadReports]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, activeMembership?.organization.id]);

  const handleSelfCheckIn = async () => {
    setActionLoading(true);
    try {
      await attendanceService.checkIn({});
      showToast('success', 'Checked in successfully');
      await loadDashboard();
    } catch (err) {
      showToast('error', 'Check-in failed', err instanceof Error ? err.message : undefined);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSelfCheckOut = async () => {
    setActionLoading(true);
    try {
      await attendanceService.checkOut({});
      showToast('success', 'Checked out successfully');
      await loadDashboard();
    } catch (err) {
      showToast('error', 'Check-out failed', err instanceof Error ? err.message : undefined);
    } finally {
      setActionLoading(false);
    }
  };

  if (!canReadReports) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Attendance Dashboard"
          description={
            activeMembership
              ? `${activeMembership.organization.name} — ${activeMembership.role.name}`
              : 'Welcome to QR Attend'
          }
          badge={
            activeMembership ? (
              <Badge variant="teal">{activeMembership.organization.type}</Badge>
            ) : undefined
          }
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadDashboard()}
              isLoading={loading}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Refresh
            </Button>
          }
        />

        <Card>
          <CardHeader
            title="Today's Attendance Status"
            description={
              todayStatus
                ? `Date: ${todayStatus.attendanceDate} (${todayStatus.policy.timezone})`
                : 'Loading today status...'
            }
            action={
              todayStatus && (
                <Badge
                  variant={
                    todayStatus.state === 'CHECKED_OUT'
                      ? 'teal'
                      : todayStatus.state === 'CHECKED_IN'
                        ? 'blue'
                        : 'amber'
                  }
                >
                  {todayStatus.state === 'NONE'
                    ? 'Not Checked In'
                    : todayStatus.state === 'CHECKED_IN'
                      ? 'Checked In'
                      : 'Completed'}
                </Badge>
              )
            }
          />

          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : todayStatus?.state === 'CHECKED_OUT' && todayStatus.record ? (
            <div className="space-y-3 rounded-control border border-teal-200 bg-brand-teal-soft/40 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-brand-navy">
                <CheckCircle2 className="h-5 w-5 text-brand-teal" />
                <span>Today&apos;s attendance is completed</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 sm:grid-cols-4">
                <div>
                  <span className="block text-slate-400">Check-In</span>
                  <strong>
                    {todayStatus.record.checkInAt
                      ? new Date(todayStatus.record.checkInAt).toLocaleTimeString()
                      : '—'}
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-400">Check-Out</span>
                  <strong>
                    {todayStatus.record.checkOutAt
                      ? new Date(todayStatus.record.checkOutAt).toLocaleTimeString()
                      : '—'}
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-400">Worked</span>
                  <strong>{todayStatus.record.workedMinutes ?? 0} min</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Status</span>
                  <strong>{todayStatus.record.status}</strong>
                </div>
              </div>
            </div>
          ) : todayStatus?.state === 'CHECKED_IN' && todayStatus.record ? (
            <div className="space-y-4">
              <div className="rounded-control border border-brand-blue/30 bg-brand-blue-soft/40 p-4 text-sm text-brand-navy">
                Checked in at{' '}
                <strong>
                  {todayStatus.record.checkInAt
                    ? new Date(todayStatus.record.checkInAt).toLocaleTimeString()
                    : '—'}
                </strong>{' '}
                ({todayStatus.record.status})
              </div>
              <div className="flex flex-wrap gap-3">
                {todayStatus.policy.requireCheckOut && (
                  <Button
                    variant="secondary"
                    isLoading={actionLoading}
                    onClick={() => void handleSelfCheckOut()}
                    leftIcon={<LogOut className="h-4 w-4" />}
                  >
                    Check Out
                  </Button>
                )}
                <Link to="/dashboard/scanner">
                  <Button variant="outline" leftIcon={<ScanLine className="h-4 w-4" />}>
                    Open QR Scanner
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Link to="/dashboard/scanner">
                <Button leftIcon={<ScanLine className="h-4 w-4" />}>
                  Scan QR to Check In
                </Button>
              </Link>
              <Button
                variant="outline"
                isLoading={actionLoading}
                onClick={() => void handleSelfCheckIn()}
                leftIcon={<LogIn className="h-4 w-4" />}
              >
                Manual Check-In
              </Button>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Quick Links" />
          <div className="flex flex-wrap gap-3">
            <Link to="/dashboard/attendance">
              <Button variant="outline">Attendance History</Button>
            </Link>
            <Link to="/dashboard/leave">
              <Button variant="outline">Leave Requests</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const statusCount = (status: string): number =>
    todaySummary?.attendanceByStatus.find((s) => s.status === status)?.count ?? 0;

  const presentToday = statusCount('PRESENT');
  const lateToday = statusCount('LATE');
  const absentToday = statusCount('ABSENT');
  const totalMarkedToday =
    presentToday + lateToday + absentToday + statusCount('HALF_DAY') + statusCount('EXCUSED');

  const attendancePct =
    totalMarkedToday > 0
      ? `${Math.round(((presentToday + lateToday) / totalMarkedToday) * 100)}%`
      : '0%';

  const isCorporate = isCorporateOrg(activeMembership?.organization.type);

  const cards = [
    ...(isCorporate
      ? [
          {
            label: 'Total Employees',
            value: todaySummary?.totals.activeEmployees ?? 0,
            icon: Users,
            tone: 'bg-brand-blue-soft text-brand-blue',
          },
        ]
      : [
          {
            label: 'Total Students',
            value: todaySummary?.totals.activeStudents ?? 0,
            icon: GraduationCap,
            tone: 'bg-brand-navy/10 text-brand-navy',
          },
        ]),
    {
      label: 'Present Today',
      value: presentToday,
      icon: UserCheck,
      tone: 'bg-brand-teal-soft text-brand-teal',
    },
    {
      label: 'Absent Today',
      value: absentToday,
      icon: UserX,
      tone: 'bg-red-50 text-red-600',
    },
    {
      label: 'Late Arrivals',
      value: lateToday,
      icon: Clock,
      tone: 'bg-brand-amber-soft text-brand-amber',
    },
    {
      label: 'Attendance %',
      value: attendancePct,
      icon: Percent,
      tone: 'bg-brand-teal-soft text-teal-700',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Dashboard"
        description={
          activeMembership
            ? `${activeMembership.organization.name} — Real-time attendance overview`
            : 'Real-time attendance overview'
        }
        badge={
          activeMembership ? (
            <Badge variant="teal">{activeMembership.organization.type}</Badge>
          ) : undefined
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadDashboard()}
            isLoading={loading}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
        }
      />

      {error && (
        <Card className="border-red-200 bg-red-50">
          <div className="flex items-center justify-between gap-4 text-sm text-red-700">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="outline" size="sm" onClick={() => void loadDashboard()}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} padding="sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">{card.label}</p>
                  {loading ? (
                    <Skeleton className="mt-2 h-7 w-16" />
                  ) : (
                    <p className="mt-1.5 text-2xl font-bold text-brand-navy">
                      {card.value}
                    </p>
                  )}
                </div>
                <div className={`rounded-control p-2 ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="14-Day Attendance Trend"
          description="Actual recorded check-ins grouped by date and status."
        />
        {loading ? (
          <Skeleton className="h-72 w-full" />
        ) : dailyRows.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-control border border-dashed border-surface-border bg-surface-muted text-sm text-slate-500">
            No attendance records logged in the last 14 days.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyRows} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="PRESENT" name="Present" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="LATE" name="Late" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="ABSENT" name="Absent" fill="#14213D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
