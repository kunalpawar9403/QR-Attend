import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, UserCheck, X } from 'lucide-react';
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
import type { RegistrationRequestItem } from '@/types/domain';

export function PendingApprovalsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<RegistrationRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Approve modal
  const [approveTarget, setApproveTarget] = useState<RegistrationRequestItem | null>(null);
  const [customCode, setCustomCode] = useState('');
  const [designation, setDesignation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reject modal
  const [rejectTarget, setRejectTarget] = useState<RegistrationRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await organizationService.listRegistrations({
        page,
        limit: 15,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(search ? { search } : {}),
      });
      setItems(res.data);
      setTotalPages(res.meta.pagination.totalPages);
      setTotalItems(res.meta.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load registration requests');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const handleApprove = async (e: FormEvent) => {
    e.preventDefault();
    if (!approveTarget) return;
    setSubmitting(true);
    try {
      await organizationService.approveRegistration(approveTarget.id, {
        ...(customCode.trim() ? { code: customCode.trim() } : {}),
        ...(designation.trim() ? { designation: designation.trim() } : {}),
      });
      showToast('success', 'Registration approved and profile linked');
      setApproveTarget(null);
      setCustomCode('');
      setDesignation('');
      await fetchList();
    } catch (err) {
      showToast('error', 'Approval failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      await organizationService.rejectRegistration(
        rejectTarget.id,
        rejectReason.trim() || undefined
      );
      showToast('info', 'Registration request rejected');
      setRejectTarget(null);
      setRejectReason('');
      await fetchList();
    } catch (err) {
      showToast('error', 'Rejection failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<RegistrationRequestItem>[] = [
    {
      key: 'applicant',
      header: 'Applicant',
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-navy">
            {r.user.firstName} {r.user.lastName}
          </p>
          <p className="text-xs text-slate-500">
            {r.user.email}
            {r.user.phone ? ` • ${r.user.phone}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Requested Role',
      render: (r) => <Badge variant="blue">{r.requestedSubjectType}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge
          variant={
            r.status === 'APPROVED'
              ? 'teal'
              : r.status === 'REJECTED'
                ? 'neutral'
                : 'amber'
          }
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'submitted',
      header: 'Requested At',
      render: (r) => new Date(r.createdAt).toLocaleString(),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.status === 'PENDING' ? (
          <div className="flex items-center gap-1.5">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setApproveTarget(r);
                setCustomCode('');
                setDesignation('');
              }}
              leftIcon={<Check className="h-3.5 w-3.5" />}
            >
              Approve
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRejectTarget(r);
                setRejectReason('');
              }}
              leftIcon={<X className="h-3.5 w-3.5 text-red-600" />}
            >
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-slate-500">
            {r.reviewedBy
              ? `By ${r.reviewedBy.firstName} ${r.reviewedBy.lastName}`
              : 'Processed'}
          </span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending Registration Requests"
        description="Review and approve employee or student join requests before granting attendance access."
        badge={
          <Badge variant="amber">
            <UserCheck className="h-3 w-3" /> Admin Approval
          </Badge>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(r) => r.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search applicants..."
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
            ]}
            className="w-44"
          />
        }
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      {/* Approve Modal */}
      <Modal
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title="Approve Registration Request"
        description={
          approveTarget
            ? `Approve ${approveTarget.user.firstName} ${approveTarget.user.lastName} as ${approveTarget.requestedSubjectType}.`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleApprove(e)} className="space-y-4">
          <Input
            label={
              approveTarget?.requestedSubjectType === 'EMPLOYEE'
                ? 'Employee Code (optional — auto-generated if blank)'
                : 'Student Code (optional — auto-generated if blank)'
            }
            value={customCode}
            onChange={(e) => setCustomCode(e.target.value)}
            placeholder={
              approveTarget?.requestedSubjectType === 'EMPLOYEE' ? 'EMP-101' : 'STU-101'
            }
          />
          {approveTarget?.requestedSubjectType === 'EMPLOYEE' && (
            <Input
              label="Designation (optional)"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="Software Engineer"
            />
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setApproveTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Confirm Approval
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Registration Request"
      >
        <form onSubmit={(e) => void handleReject(e)} className="space-y-4">
          <Input
            label="Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Explain why this request is declined"
            required
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={submitting}>
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
