import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Spinner } from '@/components/ui';
import { isModuleEnabled, type ModuleKey } from '@/config/organizationModules';
import { useAuth } from '@/context/AuthContext';
import { ModuleRestrictedPage } from '@/pages/ModuleRestrictedPage';

interface ProtectedRouteProps {
  requiredRoles?: string[];
  requiredPermission?: string;
  requiredModule?: ModuleKey;
}

export function ProtectedRoute({
  requiredRoles,
  requiredPermission,
  requiredModule,
}: ProtectedRouteProps) {
  const {
    isAuthenticated,
    isInitializing,
    activeMembership,
    hasAnyRole,
    hasPermission,
  } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-muted text-brand-navy">
        <Spinner size="lg" className="text-brand-blue" />
        <p className="text-sm font-medium text-slate-500">Verifying session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  if (
    requiredModule &&
    !isModuleEnabled(activeMembership?.organization.type, requiredModule)
  ) {
    return (
      <ModuleRestrictedPage
        reason={`This module is not enabled for ${
          activeMembership?.organization.type ?? 'this'
        } organizations.`}
      />
    );
  }

  if (requiredRoles && !hasAnyRole(requiredRoles)) {
    return <ModuleRestrictedPage reason="You do not have the required role for this page." />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <ModuleRestrictedPage reason="You do not have permission to access this module." />
    );
  }

  return <Outlet />;
}
