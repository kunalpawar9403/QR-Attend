import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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
import { operationsService } from '@/services/operationsService';
import type { ClassItem, LocationItem, ScheduleItem } from '@/types/domain';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function TimetablePage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [classId, setClassId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schedRes, clsRes, locRes] = await Promise.all([
        operationsService.listSchedules({ page, limit: 20 }),
        academicService.listClasses({ limit: 100 }),
        operationsService.listLocations({ limit: 100 }),
      ]);
      setItems(schedRes.data);
      setTotalPages(schedRes.meta.pagination.totalPages);
      setTotalItems(schedRes.meta.pagination.total);
      setClasses(clsRes.data);
      setLocations(locRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load timetable');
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
      await operationsService.createSchedule({
        name,
        dayOfWeek: Number(dayOfWeek),
        startTime,
        endTime,
        ...(classId ? { classId } : {}),
        ...(locationId ? { locationId } : {}),
      });
      showToast('success', 'Schedule entry created');
      setModalOpen(false);
      setName('');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to create schedule', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (s: ScheduleItem) => {
    try {
      await operationsService.deleteSchedule(s.id);
      showToast('success', 'Schedule entry removed');
      await fetchList();
    } catch (err) {
      showToast('error', 'Remove failed', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<ScheduleItem>[] = [
    {
      key: 'day',
      header: 'Day',
      render: (s) => <Badge variant="blue">{DAYS[s.dayOfWeek] ?? `Day ${s.dayOfWeek}`}</Badge>,
    },
    { key: 'name', header: 'Session / Subject', render: (s) => <span className="font-semibold">{s.name}</span> },
    { key: 'time', header: 'Time', render: (s) => `${s.startTime} — ${s.endTime}` },
    { key: 'class', header: 'Class', render: (s) => s.class?.name ?? '—' },
    { key: 'location', header: 'Location', render: (s) => s.location?.name ?? '—' },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <Button variant="ghost" size="sm" onClick={() => void handleDelete(s)}>
          <Trash2 className="h-3.5 w-3.5 text-red-600" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable & Schedules"
        description="Define recurring weekly class and shift schedules."
        actions={
          <Button onClick={() => setModalOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Add Schedule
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

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Schedule Entry">
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <Input
            label="Session Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Algorithms Lecture"
            required
          />
          <Select
            label="Day of Week"
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value)}
            options={DAYS.map((d, idx) => ({ label: d, value: String(idx) }))}
          />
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
          <Select
            label="Class"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            placeholder="Select Class (optional)"
            options={classes.map((c) => ({ label: c.name, value: c.id }))}
          />
          <Select
            label="Location"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            placeholder="Select Location (optional)"
            options={locations.map((l) => ({ label: l.name, value: l.id }))}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
