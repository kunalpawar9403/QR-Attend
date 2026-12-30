import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ROLE_NAMES } from '../../constants/roles';
import { AppError } from '../../utils/AppError';
import {
  buildPaginationMeta,
  getPaginationArgs,
  resolveSortOrder,
} from '../../utils/pagination';
import { provisionOrganizationRoles } from '../auth/auth.service';
import type {
  CreateOrganizationInput,
  ListOrganizationsQuery,
  UpdateOrganizationInput,
} from './organizations.schema';

const ALLOWED_SORT_FIELDS = ['name', 'slug', 'type', 'createdAt', 'updatedAt'] as const;

export async function listUserOrganizations(
  userId: string,
  query: ListOrganizationsQuery
) {
  const { page, limit, sortBy, sortOrder, search, type, isActive } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.OrganizationWhereInput = {
    deletedAt: null,
    memberships: {
      some: {
        userId,
        status: 'ACTIVE',
        deletedAt: null,
      },
    },
    ...(type ? { type } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { slug: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.organization.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        subscription: { select: { plan: true, status: true } },
      },
    }),
    prisma.organization.count({ where }),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getOrganizationById(organizationId: string) {
  const org = await prisma.organization.findFirst({
    where: { id: organizationId, deletedAt: null },
    include: {
      subscription: true,
      roles: { select: { id: true, name: true, description: true, isSystem: true } },
    },
  });
  if (!org) {
    throw new AppError('Organization not found', 404, 'NOT_FOUND');
  }
  return org;
}

export async function createOrganizationForUser(
  userId: string,
  input: CreateOrganizationInput
) {
  const existing = await prisma.organization.findUnique({
    where: { slug: input.slug.toLowerCase() },
  });
  if (existing) {
    throw new AppError('Organization slug already exists', 409, 'SLUG_EXISTS');
  }

  return prisma.$transaction(async (tx) => {
    const joinCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const org = await tx.organization.create({
      data: {
        name: input.name,
        slug: input.slug.toLowerCase(),
        joinCode,
        type: input.type,
        timezone: input.timezone,
      },
    });

    const roleMap = await provisionOrganizationRoles(tx, org.id);
    const ownerRoleId = roleMap.get(ROLE_NAMES.ORGANIZATION_OWNER)!;

    await tx.membership.create({
      data: {
        organizationId: org.id,
        userId,
        roleId: ownerRoleId,
        status: 'ACTIVE',
      },
    });

    await tx.subscription.create({
      data: {
        organizationId: org.id,
        plan: 'FREE',
        status: 'TRIALING',
      },
    });

    return org;
  });
}

export async function updateOrganization(
  organizationId: string,
  input: UpdateOrganizationInput
) {
  await getOrganizationById(organizationId);
  return prisma.organization.update({
    where: { id: organizationId },
    data: {
      ...input,
      ...(input.slug ? { slug: input.slug.toLowerCase() } : {}),
    },
  });
}

export async function softDeleteOrganization(organizationId: string) {
  await getOrganizationById(organizationId);
  return prisma.organization.update({
    where: { id: organizationId },
    data: { deletedAt: new Date(), isActive: false },
  });
}

export async function listPlatformOrganizations(
  userId: string,
  query: ListOrganizationsQuery
) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { isSuperAdmin: true },
  });
  if (!user?.isSuperAdmin) {
    throw new AppError('Super Admin privileges required', 403, 'FORBIDDEN');
  }

  const { page, limit, sortBy, sortOrder, search, type, isActive } = query;
  const { skip, take } = getPaginationArgs(page, limit);

  const where: Prisma.OrganizationWhereInput = {
    deletedAt: null,
    ...(type ? { type } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { slug: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.organization.findMany({
      where,
      skip,
      take,
      orderBy: resolveSortOrder(sortBy, sortOrder, ALLOWED_SORT_FIELDS),
      include: {
        subscription: { select: { plan: true, status: true, maxUsers: true } },
        _count: { select: { memberships: true, employees: true, students: true } },
      },
    }),
    prisma.organization.count({ where }),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function listOrganizationRoles(organizationId: string) {
  return prisma.role.findMany({
    where: { organizationId },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, description: true, isSystem: true },
  });
}
