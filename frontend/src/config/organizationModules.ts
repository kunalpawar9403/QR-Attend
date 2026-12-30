import type { OrganizationType } from '@/types/auth';

export type ModuleKey =
  | 'dashboard'
  | 'super_admin'
  | 'attendance'
  | 'scanner'
  | 'qr'
  | 'employees'
  | 'departments'
  | 'shifts'
  | 'holidays'
  | 'students'
  | 'teachers'
  | 'classes'
  | 'batches'
  | 'timetable'
  | 'leave'
  | 'reports'
  | 'users'
  | 'approvals'
  | 'notifications'
  | 'settings'
  | 'onboarding'
  | 'profile'
  | 'face_enroll'
  | 'face_history'
  | 'face_manage';

export interface OrganizationModuleProfile {
  labelOverrides: Partial<Record<ModuleKey, string>>;
  enabledModules: Set<ModuleKey>;
}

const COMMON_MODULES: ModuleKey[] = [
  'dashboard',
  'super_admin',
  'attendance',
  'scanner',
  'qr',
  'leave',
  'reports',
  'users',
  'approvals',
  'notifications',
  'settings',
  'onboarding',
  'profile',
  'face_enroll',
  'face_history',
  'face_manage',
];

const CORPORATE_PROFILE: OrganizationModuleProfile = {
  labelOverrides: {
    leave: 'Leave Management',
    settings: 'Settings & Locations',
  },
  enabledModules: new Set<ModuleKey>([
    ...COMMON_MODULES,
    'employees',
    'departments',
    'shifts',
    'holidays',
  ]),
};

const SCHOOL_PROFILE: OrganizationModuleProfile = {
  labelOverrides: {
    classes: 'Classes & Sections',
    leave: 'Leave / Absence',
    timetable: 'Timetable',
  },
  enabledModules: new Set<ModuleKey>([
    ...COMMON_MODULES,
    'students',
    'teachers',
    'classes',
    'timetable',
    'holidays',
  ]),
};

const COLLEGE_PROFILE: OrganizationModuleProfile = {
  labelOverrides: {
    teachers: 'Faculty',
    classes: 'Courses & Classes',
    leave: 'Leave / Absence',
    timetable: 'Timetable',
  },
  enabledModules: new Set<ModuleKey>([
    ...COMMON_MODULES,
    'students',
    'teachers',
    'departments',
    'classes',
    'timetable',
    'holidays',
  ]),
};

const COACHING_PROFILE: OrganizationModuleProfile = {
  labelOverrides: {
    classes: 'Courses',
    timetable: 'Lecture Scheduling',
  },
  enabledModules: new Set<ModuleKey>([
    ...COMMON_MODULES,
    'students',
    'teachers',
    'classes',
    'batches',
    'timetable',
  ]),
};

export const ORGANIZATION_MODULE_CONFIG: Record<
  OrganizationType,
  OrganizationModuleProfile
> = {
  CORPORATE: CORPORATE_PROFILE,
  OTHER: CORPORATE_PROFILE,
  SCHOOL: SCHOOL_PROFILE,
  COLLEGE: COLLEGE_PROFILE,
  UNIVERSITY: COLLEGE_PROFILE,
  COACHING: COACHING_PROFILE,
  TRAINING_CENTER: COACHING_PROFILE,
};

export function isModuleEnabled(
  orgType: OrganizationType | undefined,
  moduleKey: ModuleKey
): boolean {
  if (!orgType) return false;
  return ORGANIZATION_MODULE_CONFIG[orgType]?.enabledModules.has(moduleKey) ?? false;
}

export function getModuleLabel(
  orgType: OrganizationType | undefined,
  moduleKey: ModuleKey,
  defaultLabel: string
): string {
  if (!orgType) return defaultLabel;
  return ORGANIZATION_MODULE_CONFIG[orgType]?.labelOverrides[moduleKey] ?? defaultLabel;
}

export function isCorporateOrg(orgType: OrganizationType | undefined): boolean {
  return orgType === 'CORPORATE' || orgType === 'OTHER';
}

export function isCoachingOrg(orgType: OrganizationType | undefined): boolean {
  return orgType === 'COACHING' || orgType === 'TRAINING_CENTER';
}
