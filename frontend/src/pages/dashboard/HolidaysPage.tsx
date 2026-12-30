import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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
import type { HolidayItem } from '@/types/domain';

export function HolidaysPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<HolidayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await operationsService.listHolidays({ page, limit: 20 });
      setItems(res.data);
      setTotalPages(res.meta.pagination.totalPages);
      setTotalItems(res.meta.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load holidays');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await operationsService.createHoliday({
        name,
        date,
        isRecurring,
        ...(description ? { description } : {}),
      });
      showToast('success', 'Holiday added');
      setModalOpen(false);
      setName('');
      setDate('');
      setDescription('');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to add holiday', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (h: HolidayItem) => {
    try {
      await operationsService.deleteHoliday(h.id);
      showToast('success', 'Holiday removed');
      await fetchList();
    } catch (err) {
      showToast('error', 'Remove failed', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<HolidayItem>[] = [
    { key: 'date', header: 'Date', render: (h) => <Badge variant="navy">{h.date.slice(0, 10)}</Badge> },
    { key: 'name', header: 'Holiday', render: (h) => <span className="font-semibold">{h.name}</span> },
    {
      key: 'recurring',
      header: 'Recurrence',
      render: (h) => (
        <Badge variant={h.isRecurring ? 'teal' : 'neutral'}>
          {h.isRecurring ? 'Annual' : 'One-time'}
        </Badge>
      ),
    },
    { key: 'description', header: 'Description', render: (h) => h.description ?? '—' },
    {
      key: 'actions',
      header: 'Actions',
      render: (h) => (
        <Button variant="ghost" size="sm" onClick={() => void handleDelete(h)}>
          <Trash2 className="h-3.5 w-3.5 text-red-600" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Holiday Management"
        description="Configure organization-wide public holidays and non-working days."
        actions={
          <Button onClick={() => setModalOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Add Holiday
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(h) => h.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Holiday">
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <Input label="Holiday Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-brand-navy">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="rounded border-surface-border text-brand-blue"
            />
            <span>Recurs annually</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Add Holiday
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
