import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Plus, X } from 'lucide-react';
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
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { operationsService } from '@/services/operationsService';
import type { LeaveRequestItem } from '@/types/domain';

export function LeavePage() {
  const { showToast } = useToast();
  const { hasPermission, user } = useAuth();
  const canReview = hasPermission('leave:review');

  const [items, setItems] = useState<LeaveRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [leaveType, setLeaveType] = useState('ANNUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await operationsService.listLeave({
        page,
        limit: 15,
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setItems(res.data);
      setTotalPages(res.meta.pagination.totalPages);
      setTotalItems(res.meta.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await operationsService.createLeave({ leaveType, startDate, endDate, reason });
      showToast('success', 'Leave request submitted');
      setModalOpen(false);
      setReason('');
      await fetchList();
    } catch (err) {
      showToast('error', 'Submission failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await operationsService.reviewLeave(id, { status });
      showToast('success', `Leave request ${status.toLowerCase()}`);
      await fetchList();
    } catch (err) {
      showToast('error', 'Review failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await operationsService.cancelLeave(id);
      showToast('info', 'Leave request cancelled');
      await fetchList();
    } catch (err) {
      showToast('error', 'Cancel failed', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<LeaveRequestItem>[] = [
    {
      key: 'user',
      header: 'Requester',
      render: (l) =>
        l.user ? `${l.user.firstName} ${l.user.lastName}` : 'Member',
    },
    { key: 'type', header: 'Type', render: (l) => <Badge variant="navy">{l.leaveType}</Badge> },
    {
      key: 'dates',
      header: 'Dates',
      render: (l) => `${l.startDate.slice(0, 10)} → ${l.endDate.slice(0, 10)}`,
    },
    { key: 'reason', header: 'Reason', render: (l) => l.reason },
    {
      key: 'status',
      header: 'Status',
      render: (l) => (
        <Badge
          variant={
            l.status === 'APPROVED'
              ? 'teal'
              : l.status === 'REJECTED'
                ? 'amber'
                : l.status === 'PENDING'
                  ? 'blue'
                  : 'neutral'
          }
        >
          {l.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (l) => (
        <div className="flex items-center gap-1.5">
          {canReview && l.status === 'PENDING' && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleReview(l.id, 'APPROVED')}
                title="Approve"
              >
                <Check className="h-4 w-4 text-brand-teal" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleReview(l.id, 'REJECTED')}
                title="Reject"
              >
                <X className="h-4 w-4 text-red-600" />
              </Button>
            </>
          )}
          {l.userId === user?.id && l.status === 'PENDING' && (
            <Button variant="outline" size="sm" onClick={() => void handleCancel(l.id)}>
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Management"
        description="Submit leave requests and manage approval workflows."
        actions={
          <Button onClick={() => setModalOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Request Leave
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(l) => l.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        filters={
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Statuses"
            options={[
              { label: 'Pending', value: 'PENDING' },
              { label: 'Approved', value: 'APPROVED' },
              { label: 'Rejected', value: 'REJECTED' },
              { label: 'Cancelled', value: 'CANCELLED' },
            ]}
            className="w-44"
          />
        }
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Request Leave">
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <Select
            label="Leave Type"
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value)}
            options={[
              { label: 'Annual Leave', value: 'ANNUAL' },
              { label: 'Sick Leave', value: 'SICK' },
              { label: 'Personal Leave', value: 'PERSONAL' },
              { label: 'Academic / Study', value: 'ACADEMIC' },
            ]}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            <Input
              label="End Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </div>
          <Input
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Provide reason for leave"
            required
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
