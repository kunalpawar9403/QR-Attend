import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AuthLayout } from '@/layouts/AuthLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { JoinOrganizationPage } from '@/pages/auth/JoinOrganizationPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { PendingApprovalPage } from '@/pages/auth/PendingApprovalPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { RegisterSelectionPage } from '@/pages/auth/RegisterSelectionPage';
import { RegistrationApprovedPage } from '@/pages/auth/RegistrationApprovedPage';
import { RegistrationRejectedPage } from '@/pages/auth/RegistrationRejectedPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { LandingPage } from '@/pages/public/LandingPage';
import { AttendancePage } from '@/pages/dashboard/AttendancePage';
import { BatchesPage } from '@/pages/dashboard/BatchesPage';
import { FaceConsentPage } from '@/pages/dashboard/face/FaceConsentPage';
import { FaceEnrollmentManagementPage } from '@/pages/dashboard/face/FaceEnrollmentManagementPage';
import { FaceEnrollmentPage } from '@/pages/dashboard/face/FaceEnrollmentPage';
import { FaceVerificationHistoryPage } from '@/pages/dashboard/face/FaceVerificationHistoryPage';
import { FaceVerificationPage } from '@/pages/dashboard/face/FaceVerificationPage';
import { ClassesPage } from '@/pages/dashboard/ClassesPage';
import { DepartmentsPage } from '@/pages/dashboard/DepartmentsPage';
import { EmployeesPage } from '@/pages/dashboard/EmployeesPage';
import { HolidaysPage } from '@/pages/dashboard/HolidaysPage';
import { LeavePage } from '@/pages/dashboard/LeavePage';
import { NotificationsPage } from '@/pages/dashboard/NotificationsPage';
import { OnboardingPage } from '@/pages/dashboard/OnboardingPage';
import { OverviewPage } from '@/pages/dashboard/OverviewPage';
import { PendingApprovalsPage } from '@/pages/dashboard/PendingApprovalsPage';
import { ProfilePage } from '@/pages/dashboard/ProfilePage';
import { QrDisplayPage } from '@/pages/dashboard/QrDisplayPage';
import { QrManagementPage } from '@/pages/dashboard/QrManagementPage';
import { ReportsPage } from '@/pages/dashboard/ReportsPage';
import { ScannerPage } from '@/pages/dashboard/ScannerPage';
import { SettingsPage } from '@/pages/dashboard/SettingsPage';
import { ShiftsPage } from '@/pages/dashboard/ShiftsPage';
import { StudentsPage } from '@/pages/dashboard/StudentsPage';
import { SuperAdminPage } from '@/pages/dashboard/SuperAdminPage';
import { TeachersPage } from '@/pages/dashboard/TeachersPage';
import { TimetablePage } from '@/pages/dashboard/TimetablePage';
import { UsersPage } from '@/pages/dashboard/UsersPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export function AppRouter() {
  return (
    <Routes>
      {/* Public Website & Standalone Auth Entry Points */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterSelectionPage />} />
      <Route path="/register/organization" element={<RegisterPage />} />
      <Route path="/register/join" element={<JoinOrganizationPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Legacy /auth/* aliases */}
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/register" element={<RegisterPage />} />
      <Route path="/auth/join" element={<JoinOrganizationPage />} />
      <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

      {/* Auth Status & Reset Routes inside AuthLayout */}
      <Route path="/auth" element={<AuthLayout />}>
        <Route index element={<Navigate to="/login" replace />} />
        <Route path="pending-approval" element={<PendingApprovalPage />} />
        <Route path="registration-approved" element={<RegistrationApprovedPage />} />
        <Route path="registration-rejected" element={<RegistrationRejectedPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Protected Dashboard Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="super-admin" element={<SuperAdminPage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="scanner" element={<ScannerPage />} />
          <Route path="qr" element={<QrManagementPage />} />
          <Route path="qr/display/:id" element={<QrDisplayPage />} />
          <Route path="leave" element={<LeavePage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="onboarding" element={<OnboardingPage />} />
          <Route path="face/enroll" element={<FaceEnrollmentPage />} />
          <Route path="face/consent" element={<FaceConsentPage />} />
          <Route path="face/verify" element={<FaceVerificationPage />} />
          <Route path="face/history" element={<FaceVerificationHistoryPage />} />
          <Route element={<ProtectedRoute requiredPermission="settings:update" />}>
            <Route path="face/manage" element={<FaceEnrollmentManagementPage />} />
          </Route>

          {/* Corporate-Only Routes */}
          <Route element={<ProtectedRoute requiredModule="employees" />}>
            <Route path="employees" element={<EmployeesPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredModule="departments" />}>
            <Route path="departments" element={<DepartmentsPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredModule="shifts" />}>
            <Route path="shifts" element={<ShiftsPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredModule="holidays" />}>
            <Route path="holidays" element={<HolidaysPage />} />
          </Route>

          {/* Education & Coaching Routes */}
          <Route element={<ProtectedRoute requiredModule="students" />}>
            <Route path="students" element={<StudentsPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredModule="teachers" />}>
            <Route path="teachers" element={<TeachersPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredModule="classes" />}>
            <Route path="classes" element={<ClassesPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredModule="batches" />}>
            <Route path="batches" element={<BatchesPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredModule="timetable" />}>
            <Route path="timetable" element={<TimetablePage />} />
          </Route>

          {/* Admin / HR / Reports Routes */}
          <Route
            element={
              <ProtectedRoute
                requiredRoles={['SUPER_ADMIN', 'ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN']}
              />
            }
          >
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredRoles={[
                  'SUPER_ADMIN',
                  'ORGANIZATION_OWNER',
                  'ORGANIZATION_ADMIN',
                  'HR_MANAGER',
                ]}
              />
            }
          >
            <Route path="users" element={<UsersPage />} />
            <Route path="approvals" element={<PendingApprovalsPage />} />
          </Route>

          <Route element={<ProtectedRoute requiredPermission="reports:read" />}>
            <Route path="reports" element={<ReportsPage />} />
          </Route>
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
