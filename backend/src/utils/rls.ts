import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

/**
 * Executes a callback inside a Prisma transaction with PostgreSQL RLS
 * scoped to the validated organizationId.
 */
export async function withTenantRls<T>(
  organizationId: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_organization_id', ${organizationId}, true)`;
    return fn(tx);
  });
}
