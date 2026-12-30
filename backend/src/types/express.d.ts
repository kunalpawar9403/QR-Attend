import type { OrganizationType } from '@prisma/client';

export interface AuthContext {
  userId: string;
  email: string;
  organizationId?: string;
  organizationType?: OrganizationType;
  roleName?: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
