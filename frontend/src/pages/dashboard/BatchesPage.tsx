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
import type { BatchItem, ClassItem } from '@/types/domain';

export function BatchesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<BatchItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BatchItem | null>(null);
  const [classId, setClassId] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [batchRes, clsRes] = await Promise.all([
        academicService.listBatches({
          page,
          limit: 15,
          ...(search ? { search } : {}),
          ...(classFilter ? { classId: classFilter } : {}),
        }),
        academicService.listClasses({ limit: 100 }),
      ]);
      setItems(batchRes.data);
      setTotalPages(batchRes.meta.pagination.totalPages);
      setTotalItems(batchRes.meta.pagination.total);
      setClasses(clsRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load batches');
    } finally {
      setLoading(false);
    }
  }, [page, search, classFilter]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const openCreate = () => {
    setEditing(null);
    setClassId(classes[0]?.id ?? '');
    setName('');
    setCode('');
    setModalOpen(true);
  };

  const openEdit = (batch: BatchItem) => {
    setEditing(batch);
    setClassId(batch.classId);
    setName(batch.name);
    setCode(batch.code);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await academicService.updateBatch(editing.id, { classId, name, code });
        showToast('success', 'Batch updated');
      } else {
        await academicService.createBatch({ classId, name, code });
        showToast('success', 'Batch created');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err) {
      showToast('error', 'Operation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (batch: BatchItem) => {
    try {
      await academicService.deleteBatch(batch.id);
      showToast('success', 'Batch deactivated');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to deactivate', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<BatchItem>[] = [
    { key: 'code', header: 'Code', render: (b) => <Badge variant="navy">{b.code}</Badge> },
    { key: 'name', header: 'Batch Name', render: (b) => <span className="font-semibold">{b.name}</span> },
    { key: 'class', header: 'Class', render: (b) => b.class?.name ?? '—' },
    {
      key: 'students',
      header: 'Students',
      render: (b) => b._count?.students ?? 0,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (b) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEdit(b)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void handleDelete(b)}>
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batch Management"
        description="Group students into batches within classes."
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Add Batch
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(b) => b.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search batches..."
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
        title={editing ? 'Edit Batch' : 'Create Batch'}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Select
            label="Class"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            options={classes.map((c) => ({ label: c.name, value: c.id }))}
            required
          />
          <Input label="Batch Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Code" value={code} onChange={(e) => setCode(e.target.value)} required />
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
