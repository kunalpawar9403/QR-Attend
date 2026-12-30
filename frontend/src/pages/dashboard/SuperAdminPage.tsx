import { useCallback, useEffect, useState } from 'react';
import { Building2, Shield } from 'lucide-react';
import { Badge, DataTable, PageHeader, Select, type Column } from '@/components/ui';
import { organizationService } from '@/services/organizationService';
import type { PlatformOrganization } from '@/types/domain';

export function SuperAdminPage() {
  const [items, setItems] = useState<PlatformOrganization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const fetchOrgs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await organizationService.listPlatformOrganizations({
        page,
        limit: 15,
        ...(search ? { search } : {}),
        ...(typeFilter ? { type: typeFilter } : {}),
      });
      setItems(res.data);
      setTotalPages(res.meta.pagination.totalPages);
      setTotalItems(res.meta.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load platform organizations');
    } finally {
      setLoading(false);
    }
  }, [page, search, typeFilter]);

  useEffect(() => {
    void fetchOrgs();
  }, [fetchOrgs]);

  const columns: Column<PlatformOrganization>[] = [
    {
      key: 'name',
      header: 'Organization',
      render: (org) => (
        <div className="flex items-center gap-2.5">
          <div className="rounded-control bg-brand-blue-soft p-2 text-brand-blue">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-brand-navy">{org.name}</p>
            <p className="text-xs text-slate-500">{org.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (org) => <Badge variant="navy">{org.type}</Badge>,
    },
    {
      key: 'plan',
      header: 'Subscription',
      render: (org) => (
        <Badge variant={org.subscription?.status === 'ACTIVE' ? 'teal' : 'amber'}>
          {org.subscription?.plan ?? 'FREE'} ({org.subscription?.status ?? 'TRIALING'})
        </Badge>
      ),
    },
    {
      key: 'counts',
      header: 'Members / Staff / Students',
      render: (org) => (
        <span className="text-xs text-slate-600">
          {org._count?.memberships ?? 0} / {org._count?.employees ?? 0} /{' '}
          {org._count?.students ?? 0}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (org) => (
        <Badge variant={org.isActive ? 'teal' : 'neutral'}>
          {org.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Super Admin Dashboard"
        description="Platform-wide multi-tenant organization registry and subscription overview."
        badge={
          <Badge variant="navy">
            <Shield className="h-3 w-3" /> Super Admin
          </Badge>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(o) => o.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchOrgs()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search organizations..."
        filters={
          <Select
            aria-label="Filter by organization type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Types"
            options={[
              { label: 'Corporate', value: 'CORPORATE' },
              { label: 'School', value: 'SCHOOL' },
              { label: 'University', value: 'UNIVERSITY' },
              { label: 'Training Center', value: 'TRAINING_CENTER' },
              { label: 'Other', value: 'OTHER' },
            ]}
            className="w-44"
          />
        }
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />
    </div>
  );
}
