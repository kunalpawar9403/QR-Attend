import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  Input,
  Modal,
  PageHeader,
  type Column,
} from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { organizationService } from '@/services/organizationService';
import type { MembershipUserItem, RoleItem } from '@/types/domain';

export function TeachersPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<MembershipUserItem[]>([]);
  const [teacherRole, setTeacherRole] = useState<RoleItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rolesRes = await organizationService.listRoles();
      const foundRole = rolesRes.data.find((r) => r.name === 'TEACHER') ?? null;
      setTeacherRole(foundRole);

      const res = await organizationService.listUsers({
        page,
        limit: 15,
        ...(foundRole ? { roleId: foundRole.id } : {}),
        ...(search ? { search } : {}),
      });
      setItems(res.data);
      setTotalPages(res.meta.pagination.totalPages);
      setTotalItems(res.meta.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teachers');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void fetchTeachers();
  }, [fetchTeachers]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!teacherRole) {
      showToast('error', 'TEACHER role not configured in this organization');
      return;
    }
    setSubmitting(true);
    try {
      await organizationService.createUser({
        firstName,
        lastName,
        email,
        password,
        roleId: teacherRole.id,
      });
      showToast('success', 'Teacher added');
      setModalOpen(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      await fetchTeachers();
    } catch (err) {
      showToast('error', 'Failed to add teacher', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (m: MembershipUserItem) => {
    try {
      if (m.status === 'ACTIVE') {
        await organizationService.suspendUser(m.userId, 'Suspended by administrator');
        showToast('info', 'Teacher suspended');
      } else {
        await organizationService.activateUser(m.userId);
        showToast('success', 'Teacher activated');
      }
      await fetchTeachers();
    } catch (err) {
      showToast('error', 'Action failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleRemove = async (m: MembershipUserItem) => {
    try {
      await organizationService.removeUser(m.userId);
      showToast('success', 'Teacher removed from organization');
      await fetchTeachers();
    } catch (err) {
      showToast('error', 'Remove failed', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<MembershipUserItem>[] = [
    {
      key: 'teacher',
      header: 'Teacher',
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
        title="Teacher Management"
        description="Manage faculty and instructors with TEACHER role permissions."
        actions={
          <Button onClick={() => setModalOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Add Teacher
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(m) => m.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchTeachers()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search teachers..."
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Teacher">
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
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create Teacher
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
