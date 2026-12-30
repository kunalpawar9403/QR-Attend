import { Building2 } from 'lucide-react';
import { Badge, EmptyState, PageHeader } from '@/components/ui';

export function OrganizationsPage() {
  return (
    <div>
      <PageHeader
        title="Organizations & Tenants"
        description="Multi-tenant workspace management and isolation settings."
        badge={<Badge variant="amber">Placeholder</Badge>}
      />

      <EmptyState
        icon={<Building2 className="h-6 w-6" />}
        badge={<Badge variant="blue">Stage 2+</Badge>}
        title="Tenant Management"
        description="Organization provisioning, tenant switching, and subscription controls will be connected to the Tenant Prisma model."
      />
    </div>
  );
}
