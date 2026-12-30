import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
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
import { academicService } from '@/services/academicService';
import type { ClassItem, Department } from '@/types/domain';

export function ClassesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ClassItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClassItem | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [clsRes, deptRes] = await Promise.all([
        academicService.listClasses({
          page,
          limit: 15,
          ...(search ? { search } : {}),
          ...(departmentFilter ? { departmentId: departmentFilter } : {}),
        }),
        academicService.listDepartments({ limit: 100 }),
      ]);
      setItems(clsRes.data);
      setTotalPages(clsRes.meta.pagination.totalPages);
      setTotalItems(clsRes.meta.pagination.total);
      setDepartments(deptRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  }, [page, search, departmentFilter]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCode('');
    setAcademicYear('');
    setDepartmentId('');
    setModalOpen(true);
  };

  const openEdit = (cls: ClassItem) => {
    setEditing(cls);
    setName(cls.name);
    setCode(cls.code);
    setAcademicYear(cls.academicYear ?? '');
    setDepartmentId(cls.departmentId ?? '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name,
        code,
        ...(academicYear ? { academicYear } : {}),
        ...(departmentId ? { departmentId } : {}),
      };
      if (editing) {
        await academicService.updateClass(editing.id, payload);
        showToast('success', 'Class updated');
      } else {
        await academicService.createClass(payload);
        showToast('success', 'Class created');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err) {
      showToast('error', 'Operation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cls: ClassItem) => {
    try {
      await academicService.deleteClass(cls.id);
      showToast('success', 'Class deactivated');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to deactivate', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<ClassItem>[] = [
    { key: 'code', header: 'Code', render: (c) => <Badge variant="navy">{c.code}</Badge> },
    { key: 'name', header: 'Class Name', render: (c) => <span className="font-semibold">{c.name}</span> },
    {
      key: 'department',
      header: 'Department',
      render: (c) => c.department?.name ?? '—',
    },
    {
      key: 'academicYear',
      header: 'Academic Year',
      render: (c) => c.academicYear ?? '—',
    },
    {
      key: 'counts',
      header: 'Batches / Students',
      render: (c) => (
        <span className="text-xs text-slate-600">
          {c._count?.batches ?? 0} / {c._count?.students ?? 0}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void handleDelete(c)}>
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Management"
        description="Manage academic classes and department assignments."
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Add Class
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(c) => c.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search classes..."
        filters={
          <Select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Departments"
            options={departments.map((d) => ({ label: d.name, value: d.id }))}
            className="w-48"
          />
        }
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Class' : 'Create Class'}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input label="Class Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Code" value={code} onChange={(e) => setCode(e.target.value)} required />
          <Input
            label="Academic Year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="2026-2027"
          />
          <Select
            label="Department"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            placeholder="Select Department (optional)"
            options={departments.map((d) => ({ label: d.name, value: d.id }))}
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
