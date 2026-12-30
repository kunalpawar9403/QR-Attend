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
import { operationsService } from '@/services/operationsService';
import { organizationService } from '@/services/organizationService';
import type {
  Department,
  EmployeeItem,
  MembershipUserItem,
  ShiftItem,
} from '@/types/domain';

export function EmployeesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<EmployeeItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [shifts, setShifts] = useState<ShiftItem[]>([]);
  const [members, setMembers] = useState<MembershipUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeItem | null>(null);
  const [userId, setUserId] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [empRes, deptRes, shiftRes, usersRes] = await Promise.all([
        academicService.listEmployees({
          page,
          limit: 15,
          ...(search ? { search } : {}),
          ...(departmentFilter ? { departmentId: departmentFilter } : {}),
        }),
        academicService.listDepartments({ limit: 100 }),
        operationsService.listShifts({ limit: 100 }),
        organizationService.listUsers({ limit: 100 }),
      ]);
      setItems(empRes.data);
      setTotalPages(empRes.meta.pagination.totalPages);
      setTotalItems(empRes.meta.pagination.total);
      setDepartments(deptRes.data);
      setShifts(shiftRes.data);
      setMembers(usersRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [page, search, departmentFilter]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const openCreate = () => {
    setEditing(null);
    setUserId(members[0]?.userId ?? '');
    setEmployeeCode('');
    setDesignation('');
    setDepartmentId('');
    setShiftId('');
    setModalOpen(true);
  };

  const openEdit = (emp: EmployeeItem) => {
    setEditing(emp);
    setUserId(emp.userId);
    setEmployeeCode(emp.employeeCode);
    setDesignation(emp.designation ?? '');
    setDepartmentId(emp.departmentId ?? '');
    setShiftId(emp.shiftId ?? '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await academicService.updateEmployee(editing.id, {
          employeeCode,
          designation: designation || undefined,
          departmentId: departmentId || undefined,
          shiftId: shiftId || undefined,
        });
        showToast('success', 'Employee updated');
      } else {
        await academicService.createEmployee({
          userId,
          employeeCode,
          designation: designation || undefined,
          departmentId: departmentId || undefined,
          shiftId: shiftId || undefined,
        });
        showToast('success', 'Employee profile created');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err) {
      showToast('error', 'Operation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (emp: EmployeeItem) => {
    try {
      await academicService.deleteEmployee(emp.id);
      showToast('success', 'Employee deactivated');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to deactivate', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: Column<EmployeeItem>[] = [
    {
      key: 'code',
      header: 'Employee Code',
      render: (e) => <Badge variant="navy">{e.employeeCode}</Badge>,
    },
    {
      key: 'user',
      header: 'Employee',
      render: (e) => (
        <div>
          <p className="font-semibold text-brand-navy">
            {e.user.firstName} {e.user.lastName}
          </p>
          <p className="text-xs text-slate-500">{e.user.email}</p>
        </div>
      ),
    },
    { key: 'designation', header: 'Designation', render: (e) => e.designation ?? '—' },
    { key: 'department', header: 'Department', render: (e) => e.department?.name ?? '—' },
    { key: 'shift', header: 'Shift', render: (e) => e.shift?.name ?? '—' },
    {
      key: 'status',
      header: 'Status',
      render: (e) => (
        <Badge variant={e.isActive ? 'teal' : 'neutral'}>
          {e.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (e) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEdit(e)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void handleDelete(e)}>
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Management"
        description="Manage employee profiles, departments, and shift assignments."
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Add Employee
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(e) => e.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search employees..."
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
        title={editing ? 'Edit Employee' : 'Add Employee Profile'}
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
          <Input
            label="Employee Code"
            value={employeeCode}
            onChange={(e) => setEmployeeCode(e.target.value)}
            placeholder="EMP-001"
            required
          />
          <Input
            label="Designation"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Software Engineer"
          />
          <Select
            label="Department"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            placeholder="Select Department"
            options={departments.map((d) => ({ label: d.name, value: d.id }))}
          />
          <Select
            label="Shift"
            value={shiftId}
            onChange={(e) => setShiftId(e.target.value)}
            placeholder="Select Shift"
            options={shifts.map((s) => ({
              label: `${s.name} (${s.startTime} - ${s.endTime})`,
              value: s.id,
            }))}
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
