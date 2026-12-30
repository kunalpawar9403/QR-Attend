import { NextFunction, Request, Response } from 'express';
import type { OrganizationType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyAccessToken } from '../utils/security';

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication token is required', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is empty', 401, 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError('Invalid or expired authentication token', 401, 'INVALID_TOKEN');
    }

    const user = await prisma.user.findFirst({
      where: {
        id: payload.sub,
        isActive: true,
        suspendedAt: null,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isSuperAdmin: true,
      },
    });

    if (!user) {
      throw new AppError('User account not found, inactive, or suspended', 401, 'UNAUTHORIZED');
    }

    const requestedOrgId =
      (req.headers['x-organization-id'] as string | undefined) ?? payload.organizationId;

    let organizationId: string | undefined;
    let organizationType: OrganizationType | undefined;
    let roleName: string | undefined;
    let permissions: string[] = [];

    if (requestedOrgId) {
      const membership = await prisma.membership.findFirst({
        where: {
          organizationId: requestedOrgId,
          userId: user.id,
          status: 'ACTIVE',
          deletedAt: null,
          organization: {
            isActive: true,
            deletedAt: null,
          },
        },
        include: {
          organization: {
            select: { id: true, type: true },
          },
          role: {
            include: {
              rolePermissions: {
                include: {
                  permission: {
                    select: { code: true },
                  },
                },
              },
            },
          },
        },
      });

      if (!membership) {
        throw new AppError(
          'You do not have active access to this organization',
          403,
          'FORBIDDEN_ORGANIZATION'
        );
      }

      organizationId = membership.organizationId;
      organizationType = membership.organization.type;
      roleName = membership.role.name;
      permissions = membership.role.rolePermissions.map((rp) => rp.permission.code);
    }

    req.auth = {
      userId: user.id,
      email: user.email,
      organizationId,
      organizationType,
      roleName,
      permissions,
    };

    next();
  }
);

export const requireOrganization = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (!req.auth?.organizationId) {
    next(
      new AppError(
        'Organization context is required via x-organization-id header or token',
        400,
        'ORGANIZATION_REQUIRED'
      )
    );
    return;
  }
  next();
};

export const requirePermissions =
  (...requiredPermissions: string[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
      return;
    }

    if (
      req.auth.roleName === 'ORGANIZATION_OWNER' ||
      req.auth.roleName === 'OWNER' ||
      req.auth.roleName === 'SUPER_ADMIN' ||
      req.auth.permissions.includes('*')
    ) {
      next();
      return;
    }

    const hasAll = requiredPermissions.every((perm) =>
      req.auth?.permissions.includes(perm)
    );

    if (!hasAll) {
      next(
        new AppError(
          'Insufficient permissions for this operation',
          403,
          'FORBIDDEN'
        )
      );
      return;
    }

    next();
  };

export const requireOrganizationTypes =
  (...allowedTypes: OrganizationType[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth?.organizationType) {
      next(
        new AppError(
          'Organization context is required',
          400,
          'ORGANIZATION_REQUIRED'
        )
      );
      return;
    }

    if (!allowedTypes.includes(req.auth.organizationType)) {
      next(
        new AppError(
          `This module is not available for ${req.auth.organizationType} organizations`,
          403,
          'ORGANIZATION_TYPE_FORBIDDEN'
        )
      );
      return;
    }

    next();
  };
