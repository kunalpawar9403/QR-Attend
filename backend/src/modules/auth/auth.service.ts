import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import {
  ALL_PERMISSIONS,
  ALL_ROLE_NAMES,
  ROLE_NAMES,
  ROLE_PERMISSION_MATRIX,
} from '../../constants/roles';
import { AppError } from '../../utils/AppError';
import { logger } from '../../utils/logger';
import {
  generateSecureToken,
  hashPassword,
  hashToken,
  signAccessToken,
  verifyPassword,
} from '../../utils/security';
import type {
  ForgotPasswordInput,
  JoinOrganizationInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from './auth.schema';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

export async function provisionOrganizationRoles(
  tx: Prisma.TransactionClient,
  organizationId: string
): Promise<Map<string, string>> {
  const permissionMap = new Map<string, string>();
  for (const code of ALL_PERMISSIONS) {
    const [resource, action] = code.split(':');
    const perm = await tx.permission.upsert({
      where: { code },
      update: {},
      create: { code, resource, action, description: `Permission for ${code}` },
    });
    permissionMap.set(code, perm.id);
  }

  const roleMap = new Map<string, string>();
  for (const roleName of ALL_ROLE_NAMES) {
    const role = await tx.role.create({
      data: {
        organizationId,
        name: roleName,
        description: `System role: ${roleName}`,
        isSystem: true,
      },
    });
    roleMap.set(roleName, role.id);

    const permCodes = ROLE_PERMISSION_MATRIX[roleName];
    if (permCodes.length > 0) {
      await tx.rolePermission.createMany({
        data: permCodes
          .map((code) => permissionMap.get(code))
          .filter((id): id is string => Boolean(id))
          .map((permissionId) => ({ roleId: role.id, permissionId })),
        skipDuplicates: true,
      });
    }
  }

  return roleMap;
}

async function createRefreshTokenRecord(
  userId: string,
  meta: RequestMeta,
  familyId?: string
): Promise<{ rawToken: string; recordId: string }> {
  const rawToken = generateSecureToken(48);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  const record = await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      familyId: familyId ?? crypto.randomUUID(),
      expiresAt,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    },
  });

  return { rawToken, recordId: record.id };
}

export async function registerUserAndOrg(input: RegisterInput, meta: RequestMeta) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (existingUser) {
    throw new AppError('Email address is already registered', 409, 'EMAIL_EXISTS');
  }

  const existingOrg = await prisma.organization.findUnique({
    where: { slug: input.organizationSlug.toLowerCase() },
  });
  if (existingOrg) {
    throw new AppError('Organization slug is already taken', 409, 'SLUG_EXISTS');
  }

  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const joinCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const organization = await tx.organization.create({
      data: {
        name: input.organizationName,
        slug: input.organizationSlug.toLowerCase(),
        joinCode,
        type: input.organizationType,
        timezone: input.timezone,
      },
    });

    const roleMap = await provisionOrganizationRoles(tx, organization.id);
    const ownerRoleId = roleMap.get(ROLE_NAMES.ORGANIZATION_OWNER)!;

    await tx.subscription.create({
      data: {
        organizationId: organization.id,
        plan: 'FREE',
        status: 'TRIALING',
      },
    });

    const user = await tx.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        isActive: true,
        activatedAt: now,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isSuperAdmin: true,
        createdAt: true,
      },
    });

    await tx.membership.create({
      data: {
        organizationId: organization.id,
        userId: user.id,
        roleId: ownerRoleId,
        status: 'ACTIVE',
      },
    });

    return { user, organization, role: ROLE_NAMES.ORGANIZATION_OWNER };
  });

  const accessToken = signAccessToken({
    sub: result.user.id,
    email: result.user.email,
    organizationId: result.organization.id,
  });
  const { rawToken: refreshToken } = await createRefreshTokenRecord(result.user.id, meta);

  return {
    user: result.user,
    activeOrganizationId: result.organization.id,
    memberships: [
      {
        organization: result.organization,
        role: { name: result.role },
        permissions: [...ROLE_PERMISSION_MATRIX.ORGANIZATION_OWNER],
      },
    ],
    accessToken,
    refreshToken,
  };
}

function normalizeJoinCode(raw: string): string {
  let value = raw.trim();
  try {
    const url = new URL(value);
    const param = url.searchParams.get('code') ?? url.searchParams.get('slug');
    if (param) value = param.trim();
  } catch {
    // Not a URL; use as raw code/slug
  }
  return value.replace(/[.,/]+$/, '').trim();
}

export async function joinOrganizationRequest(
  input: JoinOrganizationInput,
  meta: RequestMeta
) {
  const code = normalizeJoinCode(input.joinCode);
  const organization = await prisma.organization.findFirst({
    where: {
      isActive: true,
      deletedAt: null,
      OR: [
        { joinCode: { equals: code, mode: 'insensitive' } },
        { slug: { equals: code.toLowerCase() } },
      ],
    },
    select: { id: true, name: true, slug: true, type: true },
  });

  if (!organization) {
    throw new AppError(
      'Invalid organization join code or invitation link',
      404,
      'INVALID_JOIN_CODE'
    );
  }

  const normalizedEmail = input.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    const passwordMatches = await verifyPassword(
      input.password,
      existingUser.passwordHash
    );
    if (!passwordMatches) {
      throw new AppError(
        'An account with this email already exists. Please use your existing password.',
        409,
        'EMAIL_EXISTS'
      );
    }

    const existingMembership = await prisma.membership.findFirst({
      where: {
        organizationId: organization.id,
        userId: existingUser.id,
        deletedAt: null,
      },
    });

    if (existingMembership?.status === 'ACTIVE') {
      throw new AppError(
        'You are already an active member of this organization',
        409,
        'ALREADY_MEMBER'
      );
    }
    if (existingMembership?.status === 'PENDING') {
      throw new AppError(
        'Your registration request for this organization is already pending approval',
        409,
        'REGISTRATION_PENDING'
      );
    }
  }

  const role = await prisma.role.findFirst({
    where: { organizationId: organization.id, name: input.subjectType },
    select: { id: true },
  });

  if (!role) {
    throw new AppError(
      `Role ${input.subjectType} is not configured for this organization`,
      500,
      'ROLE_NOT_CONFIGURED'
    );
  }

  const passwordHash = existingUser
    ? existingUser.passwordHash
    : await hashPassword(input.password);
  const now = new Date();

  const created = await prisma.$transaction(async (tx) => {
    const user = existingUser
      ? await tx.user.update({
          where: { id: existingUser.id },
          data: { phone: input.phone },
          select: { id: true, email: true, firstName: true, lastName: true },
        })
      : await tx.user.create({
          data: {
            email: normalizedEmail,
            passwordHash,
            firstName: input.firstName,
            lastName: input.lastName,
            phone: input.phone,
            isActive: true,
            activatedAt: now,
          },
          select: { id: true, email: true, firstName: true, lastName: true },
        });

    await tx.membership.upsert({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId: user.id,
        },
      },
      update: {
        roleId: role.id,
        status: 'PENDING',
        deletedAt: null,
      },
      create: {
        organizationId: organization.id,
        userId: user.id,
        roleId: role.id,
        status: 'PENDING',
      },
    });

    const request = await tx.registrationRequest.upsert({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId: user.id,
        },
      },
      update: {
        requestedSubjectType: input.subjectType,
        status: 'PENDING',
        rejectionReason: null,
        reviewedById: null,
        reviewedAt: null,
      },
      create: {
        organizationId: organization.id,
        userId: user.id,
        requestedSubjectType: input.subjectType,
        status: 'PENDING',
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: organization.id,
        actorUserId: user.id,
        action: 'REGISTRATION_REQUESTED',
        entityType: 'RegistrationRequest',
        entityId: request.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        payload: { requestedSubjectType: input.subjectType },
      },
    });

    return { user, request };
  });

  return {
    status: 'PENDING' as const,
    organization,
    requestedSubjectType: input.subjectType,
    applicant: created.user,
  };
}

export async function loginUser(input: LoginInput, meta: RequestMeta) {
  const user = await prisma.user.findFirst({
    where: {
      email: input.email.toLowerCase(),
      deletedAt: null,
    },
    include: {
      memberships: {
        where: {
          status: 'ACTIVE',
          deletedAt: null,
          organization: { isActive: true, deletedAt: null },
          ...(input.organizationId ? { organizationId: input.organizationId } : {}),
        },
        include: {
          organization: {
            select: { id: true, name: true, slug: true, type: true, timezone: true },
          },
          role: {
            include: {
              rolePermissions: {
                include: { permission: { select: { code: true } } },
              },
            },
          },
        },
      },
      registrationRequests: {
        orderBy: { createdAt: 'desc' },
        include: {
          organization: { select: { id: true, name: true, slug: true } },
        },
      },
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.suspendedAt) {
    throw new AppError(
      user.suspensionReason
        ? `Account suspended: ${user.suspensionReason}`
        : 'Account has been suspended',
      403,
      'ACCOUNT_SUSPENDED'
    );
  }

  if (!user.isActive) {
    throw new AppError('Account is not activated', 403, 'ACCOUNT_INACTIVE');
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.memberships.length === 0 && !user.isSuperAdmin) {
    const latestReq = user.registrationRequests[0];
    if (latestReq?.status === 'PENDING') {
      throw new AppError(
        'Your registration request is pending administrator approval.',
        403,
        'REGISTRATION_PENDING',
        {
          organizationName: latestReq.organization.name,
          requestedSubjectType: latestReq.requestedSubjectType,
        }
      );
    }
    if (latestReq?.status === 'REJECTED') {
      throw new AppError(
        latestReq.rejectionReason
          ? `Registration rejected: ${latestReq.rejectionReason}`
          : 'Your registration request was rejected by an administrator.',
        403,
        'REGISTRATION_REJECTED',
        {
          organizationName: latestReq.organization.name,
          requestedSubjectType: latestReq.requestedSubjectType,
          rejectionReason: latestReq.rejectionReason,
        }
      );
    }
    throw new AppError(
      'You do not have an active organization membership.',
      403,
      'NO_ACTIVE_MEMBERSHIP'
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const activeMembership = user.memberships[0];
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    organizationId: activeMembership?.organization.id,
  });

  const { rawToken: refreshToken } = await createRefreshTokenRecord(user.id, meta);

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      isSuperAdmin: user.isSuperAdmin,
    },
    activeOrganizationId: activeMembership?.organization.id ?? null,
    memberships: user.memberships.map((m) => ({
      organization: m.organization,
      role: { id: m.role.id, name: m.role.name },
      permissions: m.role.rolePermissions.map((rp) => rp.permission.code),
    })),
    accessToken,
    refreshToken,
  };
}

export async function rotateRefreshToken(rawToken: string | undefined, meta: RequestMeta) {
  if (!rawToken) {
    throw new AppError('Refresh token cookie is missing', 401, 'REFRESH_TOKEN_MISSING');
  }

  const tokenHash = hashToken(rawToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          memberships: {
            where: {
              status: 'ACTIVE',
              deletedAt: null,
              organization: { isActive: true, deletedAt: null },
            },
            include: {
              organization: {
                select: { id: true, name: true, slug: true, type: true, timezone: true },
              },
              role: {
                include: {
                  rolePermissions: {
                    include: { permission: { select: { code: true } } },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!existing) {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  // Reuse detection: if a revoked token is presented again, revoke the entire token family
  if (existing.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    logger.warn('Refresh token reuse detected; family revoked', {
      userId: existing.userId,
      familyId: existing.familyId,
    });
    throw new AppError('Refresh token has been revoked', 401, 'TOKEN_REVOKED');
  }

  if (existing.expiresAt < new Date()) {
    throw new AppError('Refresh token has expired', 401, 'TOKEN_EXPIRED');
  }

  const user = existing.user;
  if (!user.isActive || user.suspendedAt || user.deletedAt) {
    throw new AppError('User account is inactive or suspended', 403, 'ACCOUNT_INACTIVE');
  }

  const { rawToken: newRawToken, recordId: newRecordId } =
    await createRefreshTokenRecord(user.id, meta, existing.familyId);

  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: {
      revokedAt: new Date(),
      replacedByTokenId: newRecordId,
    },
  });

  const activeMembership = user.memberships[0];
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    organizationId: activeMembership?.organization.id,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      isSuperAdmin: user.isSuperAdmin,
    },
    activeOrganizationId: activeMembership?.organization.id ?? null,
    memberships: user.memberships.map((m) => ({
      organization: m.organization,
      role: { id: m.role.id, name: m.role.name },
      permissions: m.role.rolePermissions.map((rp) => rp.permission.code),
    })),
    accessToken,
    refreshToken: newRawToken,
  };
}

export async function revokeRefreshToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function requestPasswordReset(input: ForgotPasswordInput) {
  const user = await prisma.user.findFirst({
    where: { email: input.email.toLowerCase(), deletedAt: null },
    select: { id: true, email: true, isActive: true, suspendedAt: true },
  });

  if (!user || !user.isActive || user.suspendedAt) {
    // Always return generic success to prevent email enumeration
    return {
      message: 'If an account exists for this email, a password reset link has been issued.',
    };
  }

  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.PASSWORD_RESET_EXPIRES_MINUTES * 60 * 1000
  );

  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    }),
  ]);

  logger.info('Password reset token issued', { userId: user.id, expiresAt });

  return {
    message: 'If an account exists for this email, a password reset link has been issued.',
    ...(env.NODE_ENV === 'development' ? { devResetToken: rawToken } : {}),
  };
}

export async function resetUserPassword(input: ResetPasswordInput) {
  const tokenHash = hashToken(input.token);
  const resetRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
  });

  if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt < new Date()) {
    throw new AppError(
      'Password reset token is invalid or has expired',
      400,
      'INVALID_RESET_TOKEN'
    );
  }

  const passwordHash = await hashPassword(input.newPassword);
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetRecord.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetRecord.id },
      data: { usedAt: now },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: resetRecord.userId, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);

  return { message: 'Password has been reset successfully.' };
}

export async function switchUserOrganization(userId: string, organizationId: string) {
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      organizationId,
      status: 'ACTIVE',
      deletedAt: null,
      organization: { isActive: true, deletedAt: null },
    },
    include: {
      user: { select: { id: true, email: true } },
      organization: {
        select: { id: true, name: true, slug: true, type: true, timezone: true },
      },
      role: {
        include: {
          rolePermissions: { include: { permission: { select: { code: true } } } },
        },
      },
    },
  });

  if (!membership) {
    throw new AppError(
      'You do not have active membership in this organization',
      403,
      'FORBIDDEN_ORGANIZATION'
    );
  }

  const accessToken = signAccessToken({
    sub: membership.user.id,
    email: membership.user.email,
    organizationId: membership.organization.id,
  });

  return {
    activeOrganizationId: membership.organization.id,
    organization: membership.organization,
    role: { id: membership.role.id, name: membership.role.name },
    permissions: membership.role.rolePermissions.map((rp) => rp.permission.code),
    accessToken,
  };
}

export async function getCurrentUserProfile(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      avatarUrl: true,
      isSuperAdmin: true,
      isActive: true,
      activatedAt: true,
      suspendedAt: true,
      lastLoginAt: true,
      createdAt: true,
      memberships: {
        where: { status: 'ACTIVE', deletedAt: null },
        include: {
          organization: {
            select: { id: true, name: true, slug: true, type: true, timezone: true },
          },
          role: {
            include: {
              rolePermissions: { include: { permission: { select: { code: true } } } },
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  return {
    ...user,
    memberships: user.memberships.map((m) => ({
      organization: m.organization,
      role: { id: m.role.id, name: m.role.name },
      permissions: m.role.rolePermissions.map((rp) => rp.permission.code),
    })),
  };
}
