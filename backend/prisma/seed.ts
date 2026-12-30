// ==============================================================================
// QR Attend - Development Seed Script (Non-Production Sample Data Only)
// ==============================================================================
// Clearly identified sample data for local development and API exploration.
// Refuses to execute when NODE_ENV === 'production'.
// ==============================================================================

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  ALL_PERMISSIONS,
  ALL_ROLE_NAMES,
  ROLE_NAMES,
  ROLE_PERMISSION_MATRIX,
} from '../src/constants/roles';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Development seed script must not run in production.');
  }

  console.info('Seeding QR Attend development database...');

  // 1. Seed global permission catalog
  const permissionMap = new Map<string, string>();
  for (const code of ALL_PERMISSIONS) {
    const [resource, action] = code.split(':');
    const perm = await prisma.permission.upsert({
      where: { code },
      update: {},
      create: {
        code,
        resource,
        action,
        description: `Permission for ${code}`,
      },
    });
    permissionMap.set(code, perm.id);
  }

  // 2. Seed sample organization
  const org = await prisma.organization.upsert({
    where: { slug: 'sample-dev-academy' },
    update: {},
    create: {
      name: '[SAMPLE DEV] Horizon Academy & Corp',
      slug: 'sample-dev-academy',
      joinCode: 'SAMPLE26',
      type: 'UNIVERSITY',
      timezone: 'UTC',
      settings: { qrTtlSeconds: 60, allowManualCorrections: true },
    },
  });

  await prisma.subscription.upsert({
    where: { organizationId: org.id },
    update: {},
    create: {
      organizationId: org.id,
      plan: 'PRO',
      status: 'TRIALING',
      maxUsers: 250,
      maxLocations: 10,
    },
  });

  // 3. Seed all 8 standard roles and their role-permission mappings
  const roleMap = new Map<string, string>();
  for (const roleName of ALL_ROLE_NAMES) {
    const role = await prisma.role.upsert({
      where: { organizationId_name: { organizationId: org.id, name: roleName } },
      update: {},
      create: {
        organizationId: org.id,
        name: roleName,
        description: `System role: ${roleName}`,
        isSystem: true,
      },
    });
    roleMap.set(roleName, role.id);

    const perms = ROLE_PERMISSION_MATRIX[roleName];
    for (const permCode of perms) {
      const permId = permissionMap.get(permCode);
      if (permId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
          update: {},
          create: { roleId: role.id, permissionId: permId },
        });
      }
    }
  }

  // 4. Seed sample development users (dev-only password)
  const devPasswordHash = await bcrypt.hash('DevSamplePass!2026', 10);
  const now = new Date();

  const adminUser = await prisma.user.upsert({
    where: { email: 'sample.admin@dev.qrattend.local' },
    update: {},
    create: {
      email: 'sample.admin@dev.qrattend.local',
      passwordHash: devPasswordHash,
      firstName: 'Sample',
      lastName: 'Owner',
      isSuperAdmin: true,
      isActive: true,
      activatedAt: now,
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: 'sample.student@dev.qrattend.local' },
    update: {},
    create: {
      email: 'sample.student@dev.qrattend.local',
      passwordHash: devPasswordHash,
      firstName: 'Sample',
      lastName: 'Student',
      isActive: true,
      activatedAt: now,
    },
  });

  await prisma.membership.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: adminUser.id } },
    update: { roleId: roleMap.get(ROLE_NAMES.ORGANIZATION_OWNER)! },
    create: {
      organizationId: org.id,
      userId: adminUser.id,
      roleId: roleMap.get(ROLE_NAMES.ORGANIZATION_OWNER)!,
      status: 'ACTIVE',
    },
  });

  await prisma.membership.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: studentUser.id } },
    update: { roleId: roleMap.get(ROLE_NAMES.STUDENT)! },
    create: {
      organizationId: org.id,
      userId: studentUser.id,
      roleId: roleMap.get(ROLE_NAMES.STUDENT)!,
      status: 'ACTIVE',
    },
  });

  // 5. Seed sample department, class, batch, location, and shift
  const dept = await prisma.department.upsert({
    where: { organizationId_code: { organizationId: org.id, code: 'SAMPLE-CS' } },
    update: {},
    create: {
      organizationId: org.id,
      name: '[SAMPLE] Computer Science',
      code: 'SAMPLE-CS',
    },
  });

  const cls = await prisma.class.upsert({
    where: { organizationId_code: { organizationId: org.id, code: 'SAMPLE-CS101' } },
    update: {},
    create: {
      organizationId: org.id,
      departmentId: dept.id,
      name: '[SAMPLE] CS Foundations',
      code: 'SAMPLE-CS101',
      academicYear: '2026-2027',
    },
  });

  const batch = await prisma.batch.upsert({
    where: {
      organizationId_classId_code: {
        organizationId: org.id,
        classId: cls.id,
        code: 'SAMPLE-B1',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      classId: cls.id,
      name: '[SAMPLE] Batch A',
      code: 'SAMPLE-B1',
    },
  });

  await prisma.student.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: studentUser.id } },
    update: {},
    create: {
      organizationId: org.id,
      userId: studentUser.id,
      classId: cls.id,
      batchId: batch.id,
      studentCode: 'SAMPLE-STU-001',
      rollNumber: '001',
    },
  });

  await prisma.location.upsert({
    where: { organizationId_code: { organizationId: org.id, code: 'SAMPLE-MAIN' } },
    update: {},
    create: {
      organizationId: org.id,
      name: '[SAMPLE] Main Hall',
      code: 'SAMPLE-MAIN',
      radiusMeters: 150,
    },
  });

  await prisma.shift.upsert({
    where: { organizationId_name: { organizationId: org.id, name: '[SAMPLE] Morning Shift' } },
    update: {},
    create: {
      organizationId: org.id,
      name: '[SAMPLE] Morning Shift',
      startTime: '09:00:00',
      endTime: '17:00:00',
      graceMinutes: 15,
    },
  });

  console.info('Development seed completed.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
