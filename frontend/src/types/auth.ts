export type RoleName =
  | 'SUPER_ADMIN'
  | 'ORGANIZATION_OWNER'
  | 'ORGANIZATION_ADMIN'
  | 'HR_MANAGER'
  | 'TEACHER'
  | 'EMPLOYEE'
  | 'STUDENT'
  | 'PARENT';

export type OrganizationType =
  | 'CORPORATE'
  | 'SCHOOL'
  | 'COLLEGE'
  | 'COACHING'
  | 'UNIVERSITY'
  | 'TRAINING_CENTER'
  | 'OTHER';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isSuperAdmin?: boolean;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  type: OrganizationType;
  timezone: string;
}

export interface UserMembership {
  organization: OrganizationSummary;
  role: {
    id?: string;
    name: string;
  };
  permissions: string[];
}

export interface AuthSessionResponse {
  user: AuthUser;
  activeOrganizationId: string | null;
  memberships: UserMembership[];
  accessToken: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  organizationName: string;
  organizationSlug: string;
  organizationType: OrganizationType;
  timezone: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  organizationId?: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface CreateOrganizationPayload {
  name: string;
  slug: string;
  type: OrganizationType;
  timezone: string;
}

export interface JoinOrganizationPayload {
  joinCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  subjectType: 'EMPLOYEE' | 'STUDENT';
}

export interface JoinOrganizationResponse {
  status: 'PENDING';
  organization: {
    id: string;
    name: string;
    slug: string;
    type: OrganizationType;
  };
  requestedSubjectType: 'EMPLOYEE' | 'STUDENT';
}
