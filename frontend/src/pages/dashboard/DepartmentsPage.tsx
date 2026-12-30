import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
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
import { academicService } from '@/services/academicService';
import type { Department } from '@/types/domain';

export function DepartmentsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await academicService.listDepartments({
        page,
        limit: 15,
        ...(search ? { search } : {}),
      });
      setItems(res.data);
      setTotalPages(res.meta.pagination.totalPages);
      setTotalItems(res.meta.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCode('');
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditing(dept);
    setName(dept.name);
    setCode(dept.code);
    setDescription(dept.description ?? '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await academicService.updateDepartment(editing.id, { name, code, description });
        showToast('success', 'Department updated');
      } else {
        await academicService.createDepartment({ name, code, description });
        showToast('success', 'Department created');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err) {
      showToast('error', 'Operation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (dept: Department) => {
    try {
      await academicService.deleteDepartment(dept.id);
      showToast('success', 'Department deactivated');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to deactivate', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<Department>[] = [
    { key: 'code', header: 'Code', render: (d) => <Badge variant="navy">{d.code}</Badge> },
    {
      key: 'name',
      header: 'Department Name',
      render: (d) => (
        <div>
          <p className="font-semibold text-brand-navy">{d.name}</p>
          {d.description && <p className="text-xs text-slate-500">{d.description}</p>}
        </div>
      ),
    },
    {
      key: 'counts',
      header: 'Employees / Classes',
      render: (d) => (
        <span className="text-xs text-slate-600">
          {d._count?.employees ?? 0} / {d._count?.classes ?? 0}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <Badge variant={d.isActive ? 'teal' : 'neutral'}>
          {d.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (d) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEdit(d)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void handleDelete(d)}>
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Department Management"
        description="Organize employees and academic classes by department."
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Add Department
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(d) => d.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search departments..."
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Department' : 'Create Department'}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input
            label="Department Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              {editing ? 'Save Changes' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
