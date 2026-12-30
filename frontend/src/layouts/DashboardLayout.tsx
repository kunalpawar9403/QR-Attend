import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Palmtree,
  PlusCircle,
  QrCode,
  ScanLine,
  School,
  Settings,
  Shield,
  UserCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui';
import {
  getModuleLabel,
  isModuleEnabled,
  type ModuleKey,
} from '@/config/organizationModules';
import { useAuth } from '@/context/AuthContext';

interface NavItem {
  module: ModuleKey;
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  allowedRoles?: string[];
  requiredPermission?: string;
  superAdminOnly?: boolean;
}

const navItems: NavItem[] = [
  { module: 'dashboard', label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, end: true },
  {
    module: 'super_admin',
    label: 'Super Admin',
    to: '/dashboard/super-admin',
    icon: Shield,
    superAdminOnly: true,
  },
  {
    module: 'attendance',
    label: 'Attendance',
    to: '/dashboard/attendance',
    icon: ClipboardCheck,
    requiredPermission: 'attendance:create',
  },
  {
    module: 'scanner',
    label: 'QR Scanner',
    to: '/dashboard/scanner',
    icon: ScanLine,
    allowedRoles: ['EMPLOYEE', 'STUDENT', 'TEACHER'],
  },
  {
    module: 'qr',
    label: 'QR Management',
    to: '/dashboard/qr',
    icon: QrCode,
    requiredPermission: 'qr:create',
  },
  {
    module: 'employees',
    label: 'Employees',
    to: '/dashboard/employees',
    icon: Briefcase,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'HR_MANAGER'],
  },
  {
    module: 'students',
    label: 'Students',
    to: '/dashboard/students',
    icon: GraduationCap,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'TEACHER'],
  },
  {
    module: 'teachers',
    label: 'Teachers',
    to: '/dashboard/teachers',
    icon: School,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN'],
  },
  {
    module: 'departments',
    label: 'Departments',
    to: '/dashboard/departments',
    icon: Building2,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'HR_MANAGER'],
  },
  {
    module: 'classes',
    label: 'Classes',
    to: '/dashboard/classes',
    icon: Layers,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'TEACHER'],
  },
  {
    module: 'batches',
    label: 'Batches',
    to: '/dashboard/batches',
    icon: Layers,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'TEACHER'],
  },
  {
    module: 'shifts',
    label: 'Shifts',
    to: '/dashboard/shifts',
    icon: Clock,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'HR_MANAGER'],
  },
  {
    module: 'timetable',
    label: 'Timetable',
    to: '/dashboard/timetable',
    icon: CalendarRange,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'TEACHER'],
  },
  { module: 'leave', label: 'Leave', to: '/dashboard/leave', icon: CalendarDays },
  {
    module: 'holidays',
    label: 'Holidays',
    to: '/dashboard/holidays',
    icon: Palmtree,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'HR_MANAGER'],
  },
  {
    module: 'reports',
    label: 'Reports',
    to: '/dashboard/reports',
    icon: BarChart3,
    requiredPermission: 'reports:read',
  },
  {
    module: 'users',
    label: 'Users & Roles',
    to: '/dashboard/users',
    icon: Users,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'HR_MANAGER'],
  },
  {
    module: 'approvals',
    label: 'Approvals',
    to: '/dashboard/approvals',
    icon: UserCheck,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN', 'HR_MANAGER'],
  },
  { module: 'notifications', label: 'Notifications', to: '/dashboard/notifications', icon: Bell },
  { module: 'face_enroll', label: 'Face Enrollment', to: '/dashboard/face/enroll', icon: UserCheck },
  { module: 'face_history', label: 'Face History', to: '/dashboard/face/history', icon: ClipboardCheck },
  {
    module: 'face_manage',
    label: 'Face Policy',
    to: '/dashboard/face/manage',
    icon: Shield,
    requiredPermission: 'settings:update',
  },
  {
    module: 'settings',
    label: 'Settings',
    to: '/dashboard/settings',
    icon: Settings,
    allowedRoles: ['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN'],
  },
  { module: 'onboarding', label: 'New Organization', to: '/dashboard/onboarding', icon: PlusCircle },
];

export function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, memberships, activeMembership, switchOrganization, logout, hasAnyRole, hasPermission } =
    useAuth();
  const navigate = useNavigate();

  const activeOrgType = activeMembership?.organization.type;

  const visibleNavItems = navItems.filter((item) => {
    if (item.superAdminOnly && !user?.isSuperAdmin) return false;
    if (!item.superAdminOnly && !isModuleEnabled(activeOrgType, item.module)) {
      return false;
    }
    if (item.allowedRoles && !hasAnyRole(item.allowedRoles)) return false;
    if (item.requiredPermission && !hasPermission(item.requiredPermission)) return false;
    return true;
  });

  const handleLogout = async () => {
    await logout();
    navigate('/auth/login', { replace: true });
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
      {visibleNavItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-blue text-brand-white'
                  : 'text-slate-300 hover:bg-brand-navy-light hover:text-brand-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {getModuleLabel(activeOrgType, item.module, item.label)}
            </span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-surface-muted">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-brand-navy text-brand-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-blue">
            <QrCode className="h-5 w-5 text-brand-white" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight">QR Attend</p>
            <p className="truncate text-[11px] text-slate-400">
              {activeMembership?.organization.name ?? 'SaaS Workspace'}
            </p>
          </div>
        </div>

        {renderNavLinks()}

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-brand-navy-light hover:text-brand-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-brand-navy/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-brand-navy text-brand-white shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-control bg-brand-blue">
                  <QrCode className="h-4 w-4 text-brand-white" />
                </div>
                <span className="text-sm font-bold">QR Attend</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-control p-1 text-slate-300 hover:bg-brand-navy-light hover:text-brand-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderNavLinks(() => setMobileOpen(false))}

            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-sm font-medium text-slate-300 hover:bg-brand-navy-light hover:text-brand-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-surface-border bg-brand-white px-4 sm:px-6 lg:px-8 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-control p-2 text-brand-navy hover:bg-surface-subtle lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {memberships.length > 0 && (
              <select
                aria-label="Switch active organization"
                value={activeMembership?.organization.id ?? ''}
                onChange={(e) => void switchOrganization(e.target.value)}
                className="max-w-[220px] truncate rounded-control border border-surface-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-brand-navy focus:border-brand-blue focus:outline-none sm:max-w-xs"
              >
                {memberships.map((m) => (
                  <option key={m.organization.id} value={m.organization.id}>
                    {m.organization.name} ({m.role.name})
                  </option>
                ))}
              </select>
            )}

            {activeMembership && (
              <Badge variant="blue" className="hidden md:inline-flex">
                {activeMembership.role.name}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard/notifications"
              aria-label="Notifications"
              className="rounded-control p-2 text-slate-500 hover:bg-surface-subtle hover:text-brand-navy"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <Link
              to="/dashboard/profile"
              className="flex items-center gap-2 rounded-control px-2 py-1.5 text-xs font-medium text-brand-navy hover:bg-surface-subtle"
            >
              <UserCircle2 className="h-4 w-4 text-brand-blue" />
              <span className="hidden sm:inline">
                {user?.firstName} {user?.lastName}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
