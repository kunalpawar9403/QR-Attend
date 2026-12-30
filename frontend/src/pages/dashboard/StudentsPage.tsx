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
import { organizationService } from '@/services/organizationService';
import type {
  BatchItem,
  ClassItem,
  MembershipUserItem,
  StudentItem,
} from '@/types/domain';

export function StudentsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<StudentItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [members, setMembers] = useState<MembershipUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentItem | null>(null);
  const [userId, setUserId] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [classId, setClassId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [stuRes, clsRes, batchRes, usersRes] = await Promise.all([
        academicService.listStudents({
          page,
          limit: 15,
          ...(search ? { search } : {}),
          ...(classFilter ? { classId: classFilter } : {}),
        }),
        academicService.listClasses({ limit: 100 }),
        academicService.listBatches({ limit: 100 }),
        organizationService.listUsers({ limit: 100 }),
      ]);
      setItems(stuRes.data);
      setTotalPages(stuRes.meta.pagination.totalPages);
      setTotalItems(stuRes.meta.pagination.total);
      setClasses(clsRes.data);
      setBatches(batchRes.data);
      setMembers(usersRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [page, search, classFilter]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const openCreate = () => {
    setEditing(null);
    setUserId(members[0]?.userId ?? '');
    setStudentCode('');
    setRollNumber('');
    setClassId('');
    setBatchId('');
    setModalOpen(true);
  };

  const openEdit = (stu: StudentItem) => {
    setEditing(stu);
    setUserId(stu.userId);
    setStudentCode(stu.studentCode);
    setRollNumber(stu.rollNumber ?? '');
    setClassId(stu.classId ?? '');
    setBatchId(stu.batchId ?? '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await academicService.updateStudent(editing.id, {
          studentCode,
          rollNumber: rollNumber || undefined,
          classId: classId || undefined,
          batchId: batchId || undefined,
        });
        showToast('success', 'Student updated');
      } else {
        await academicService.createStudent({
          userId,
          studentCode,
          rollNumber: rollNumber || undefined,
          classId: classId || undefined,
          batchId: batchId || undefined,
        });
        showToast('success', 'Student profile created');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err) {
      showToast('error', 'Operation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (stu: StudentItem) => {
    try {
      await academicService.deleteStudent(stu.id);
      showToast('success', 'Student deactivated');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to deactivate', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<StudentItem>[] = [
    {
      key: 'code',
      header: 'Student Code',
      render: (s) => <Badge variant="navy">{s.studentCode}</Badge>,
    },
    {
      key: 'user',
      header: 'Student',
      render: (s) => (
        <div>
          <p className="font-semibold text-brand-navy">
            {s.user.firstName} {s.user.lastName}
          </p>
          <p className="text-xs text-slate-500">{s.user.email}</p>
        </div>
      ),
    },
    { key: 'roll', header: 'Roll #', render: (s) => s.rollNumber ?? '—' },
    { key: 'class', header: 'Class', render: (s) => s.class?.name ?? '—' },
    { key: 'batch', header: 'Batch', render: (s) => s.batch?.name ?? '—' },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <Badge variant={s.isActive ? 'teal' : 'neutral'}>
          {s.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void handleDelete(s)}>
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Management"
        description="Manage enrolled students, class assignments, and batches."
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Add Student
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(s) => s.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search students..."
        filters={
          <Select
            aria-label="Filter by class"
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Classes"
            options={classes.map((c) => ({ label: c.name, value: c.id }))}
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
        title={editing ? 'Edit Student' : 'Add Student Profile'}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {!editing && (
            <Select
              label="Organization Member"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              options={members.map((m) => ({
                label: `${m.user.firstName} ${m.user.lastName} (${m.user.email})`,
                value: m.userId,
              }))}
              required
            />
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Student Code"
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value)}
              placeholder="STU-001"
              required
            />
            <Input
              label="Roll Number"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="001"
            />
          </div>
          <Select
            label="Class"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            placeholder="Select Class"
            options={classes.map((c) => ({ label: c.name, value: c.id }))}
          />
          <Select
            label="Batch"
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            placeholder="Select Batch"
            options={batches.map((b) => ({ label: b.name, value: b.id }))}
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
