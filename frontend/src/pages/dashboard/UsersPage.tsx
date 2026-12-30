import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  Input,
  Modal,
  PageHeader,
  Select,
  type Column,
} from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { organizationService } from '@/services/organizationService';
import type { MembershipUserItem, RoleItem } from '@/types/domain';

export function UsersPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<MembershipUserItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        organizationService.listUsers({
          page,
          limit: 15,
          ...(search ? { search } : {}),
          ...(roleFilter ? { roleId: roleFilter } : {}),
        }),
        organizationService.listRoles(),
      ]);
      setItems(usersRes.data);
      setTotalPages(usersRes.meta.pagination.totalPages);
      setTotalItems(usersRes.meta.pagination.total);
      setRoles(rolesRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await organizationService.createUser({
        firstName,
        lastName,
        email,
        password,
        roleId: roleId || roles[0]?.id || '',
      });
      showToast('success', 'User added to organization');
      setModalOpen(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to create user', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (m: MembershipUserItem) => {
    try {
      if (m.status === 'ACTIVE') {
        await organizationService.suspendUser(m.userId, 'Suspended by administrator');
        showToast('info', 'Account suspended');
      } else {
        await organizationService.activateUser(m.userId);
        showToast('success', 'Account activated');
      }
      await fetchList();
    } catch (err) {
      showToast('error', 'Action failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleRemove = async (m: MembershipUserItem) => {
    try {
      await organizationService.removeUser(m.userId);
      showToast('success', 'User removed');
      await fetchList();
    } catch (err) {
      showToast('error', 'Remove failed', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<MembershipUserItem>[] = [
    {
      key: 'user',
      header: 'Member',
      render: (m) => (
        <div>
          <p className="font-semibold text-brand-navy">
            {m.user.firstName} {m.user.lastName}
          </p>
          <p className="text-xs text-slate-500">{m.user.email}</p>
        </div>
      ),
    },
    { key: 'role', header: 'Role', render: (m) => <Badge variant="blue">{m.role.name}</Badge> },
    {
      key: 'status',
      header: 'Status',
      render: (m) => (
        <Badge variant={m.status === 'ACTIVE' ? 'teal' : 'amber'}>{m.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (m) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void handleToggleStatus(m)}
            title={m.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
          >
            {m.status === 'ACTIVE' ? (
              <ShieldAlert className="h-3.5 w-3.5 text-brand-amber" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-brand-teal" />
            )}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void handleRemove(m)}>
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Roles"
        description="Manage organization members, role assignments, and account activation."
        actions={
          <Button
            onClick={() => {
              setRoleId(roles[0]?.id ?? '');
              setModalOpen(true);
            }}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Member
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(m) => m.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search members..."
        filters={
          <Select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Roles"
            options={roles.map((r) => ({ label: r.name, value: r.id }))}
            className="w-48"
          />
        }
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Organization Member">
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
            <Input
              label="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Initial Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
          <Select
            label="Role"
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            options={roles.map((r) => ({ label: r.name, value: r.id }))}
            required
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create Member
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
