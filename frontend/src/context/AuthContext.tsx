import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getCookieValue,
  registerSessionExpiredHandler,
  setAccessToken,
  setActiveOrganizationId,
} from '@/services/apiClient';
import { authService } from '@/services/authService';
import type {
  AuthSessionResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UserMembership,
} from '@/types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  memberships: UserMembership[];
  activeMembership: UserMembership | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  sessionExpired: boolean;
  clearSessionExpired: () => void;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  switchOrganization: (organizationId: string) => Promise<void>;
  refreshSession: () => Promise<boolean>;
  hasPermission: (permission: string) => boolean;
  hasAnyRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [memberships, setMemberships] = useState<UserMembership[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const applySession = useCallback((session: AuthSessionResponse) => {
    setAccessToken(session.accessToken);
    setActiveOrganizationId(session.activeOrganizationId);
    setUser(session.user);
    setMemberships(session.memberships);
    setActiveOrgId(session.activeOrganizationId);
    setSessionExpired(false);
  }, []);

  const clearSession = useCallback((expired = false) => {
    setAccessToken(null);
    setActiveOrganizationId(null);
    setUser(null);
    setMemberships([]);
    setActiveOrgId(null);
    if (expired) {
      setSessionExpired(true);
    }
  }, []);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    try {
      const response = await authService.refresh();
      applySession(response.data);
      return true;
    } catch {
      clearSession(false);
      return false;
    }
  }, [applySession, clearSession]);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      clearSession(true);
    });

    void (async () => {
      if (getCookieValue('XSRF-TOKEN')) {
        await refreshSession();
      }
      setIsInitializing(false);
    })();
  }, [clearSession, refreshSession]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await authService.login(payload);
      applySession(response.data);
    },
    [applySession]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await authService.register(payload);
      applySession(response.data);
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clearSession(false);
    }
  }, [clearSession]);

  const switchOrganization = useCallback(async (organizationId: string) => {
    const response = await authService.switchOrganization(organizationId);
    setAccessToken(response.data.accessToken);
    setActiveOrganizationId(response.data.activeOrganizationId);
    setActiveOrgId(response.data.activeOrganizationId);
  }, []);

  const activeMembership = useMemo(() => {
    if (!activeOrgId) return memberships[0] ?? null;
    return memberships.find((m) => m.organization.id === activeOrgId) ?? memberships[0] ?? null;
  }, [activeOrgId, memberships]);

  const hasPermission = useCallback(
    (permission: string): boolean => {
      if (!activeMembership) return false;
      const roleName = activeMembership.role.name;
      if (
        roleName === 'ORGANIZATION_OWNER' ||
        roleName === 'SUPER_ADMIN' ||
        user?.isSuperAdmin
      ) {
        return true;
      }
      return activeMembership.permissions.includes(permission);
    },
    [activeMembership, user?.isSuperAdmin]
  );

  const hasAnyRole = useCallback(
    (roles: string[]): boolean => {
      if (user?.isSuperAdmin && roles.includes('SUPER_ADMIN')) return true;
      if (!activeMembership) return false;
      return roles.includes(activeMembership.role.name);
    },
    [activeMembership, user?.isSuperAdmin]
  );

  const value: AuthContextValue = {
    user,
    memberships,
    activeMembership,
    isAuthenticated: Boolean(user),
    isInitializing,
    sessionExpired,
    clearSessionExpired: () => setSessionExpired(false),
    login,
    register,
    logout,
    switchOrganization,
    refreshSession,
    hasPermission,
    hasAnyRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
