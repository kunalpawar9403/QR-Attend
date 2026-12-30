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
import { operationsService } from '@/services/operationsService';
import type { ShiftItem } from '@/types/domain';

export function ShiftsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ShiftItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShiftItem | null>(null);
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [graceMinutes, setGraceMinutes] = useState('15');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await operationsService.listShifts({ page, limit: 15 });
      setItems(res.data);
      setTotalPages(res.meta.pagination.totalPages);
      setTotalItems(res.meta.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shifts');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setStartTime('09:00');
    setEndTime('17:00');
    setGraceMinutes('15');
    setModalOpen(true);
  };

  const openEdit = (s: ShiftItem) => {
    setEditing(s);
    setName(s.name);
    setStartTime(s.startTime.slice(0, 5));
    setEndTime(s.endTime.slice(0, 5));
    setGraceMinutes(String(s.graceMinutes));
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name,
        startTime,
        endTime,
        graceMinutes: Number(graceMinutes),
      };
      if (editing) {
        await operationsService.updateShift(editing.id, payload);
        showToast('success', 'Shift updated');
      } else {
        await operationsService.createShift(payload);
        showToast('success', 'Shift created');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err) {
      showToast('error', 'Operation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (s: ShiftItem) => {
    try {
      await operationsService.deleteShift(s.id);
      showToast('success', 'Shift deactivated');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to deactivate', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<ShiftItem>[] = [
    { key: 'name', header: 'Shift Name', render: (s) => <span className="font-semibold">{s.name}</span> },
    { key: 'window', header: 'Time Window', render: (s) => `${s.startTime} — ${s.endTime}` },
    { key: 'grace', header: 'Grace Period', render: (s) => `${s.graceMinutes} min` },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <Badge variant={s.isActive ? 'teal' : 'neutral'}>{s.isActive ? 'Active' : 'Inactive'}</Badge>,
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
        title="Shift Management"
        description="Configure work shifts, start/end times, and late arrival grace periods."
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Add Shift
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
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Shift' : 'Create Shift'}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input label="Shift Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Start Time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <Input
              label="End Time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>
          <Input
            label="Grace Minutes"
            type="number"
            min={0}
            max={180}
            value={graceMinutes}
            onChange={(e) => setGraceMinutes(e.target.value)}
            required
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
