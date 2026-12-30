import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { MapPin, Plus, Save, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataTable,
  Input,
  Modal,
  PageHeader,
  type Column,
} from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { operationsService } from '@/services/operationsService';
import type { LocationItem } from '@/types/domain';

const DAY_LABELS = [
  { label: 'Sun', value: 0 },
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
];

export function SettingsPage() {
  const { showToast } = useToast();
  const [timezone, setTimezone] = useState('UTC');
  const [orgName, setOrgName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [plan, setPlan] = useState('FREE');
  const [workingDays, setWorkingDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [graceMinutes, setGraceMinutes] = useState('15');
  const [lateThresholdMinutes, setLateThresholdMinutes] = useState('15');
  const [halfDayThresholdMinutes, setHalfDayThresholdMinutes] = useState('240');
  const [standardWorkMinutes, setStandardWorkMinutes] = useState('480');
  const [defaultBreakMinutes, setDefaultBreakMinutes] = useState('60');
  const [attendanceCutoffTime, setAttendanceCutoffTime] = useState('23:59');
  const [requireCheckOut, setRequireCheckOut] = useState(true);
  const [allowMultipleShifts, setAllowMultipleShifts] = useState(true);

  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [locModalOpen, setLocModalOpen] = useState(false);
  const [locName, setLocName] = useState('');
  const [locCode, setLocCode] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locRadius, setLocRadius] = useState('100');

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, locRes] = await Promise.all([
        operationsService.getOrgSettings(),
        operationsService.listLocations({ limit: 50 }),
      ]);
      setTimezone(settingsRes.data.timezone);
      setOrgName(settingsRes.data.name);
      setJoinCode(settingsRes.data.joinCode ?? settingsRes.data.slug);
      setPlan(settingsRes.data.subscription?.plan ?? 'FREE');
      const s = settingsRes.data.settings ?? {};
      if (Array.isArray(s.workingDays)) setWorkingDays(s.workingDays as number[]);
      if (typeof s.graceMinutes === 'number') setGraceMinutes(String(s.graceMinutes));
      if (typeof s.lateThresholdMinutes === 'number')
        setLateThresholdMinutes(String(s.lateThresholdMinutes));
      if (typeof s.halfDayThresholdMinutes === 'number')
        setHalfDayThresholdMinutes(String(s.halfDayThresholdMinutes));
      if (typeof s.standardWorkMinutes === 'number')
        setStandardWorkMinutes(String(s.standardWorkMinutes));
      if (typeof s.defaultBreakMinutes === 'number')
        setDefaultBreakMinutes(String(s.defaultBreakMinutes));
      if (typeof s.attendanceCutoffTime === 'string')
        setAttendanceCutoffTime(s.attendanceCutoffTime);
      if (typeof s.requireCheckOut === 'boolean') setRequireCheckOut(s.requireCheckOut);
      if (typeof s.allowMultipleShifts === 'boolean')
        setAllowMultipleShifts(s.allowMultipleShifts);
      setLocations(locRes.data);
    } catch (err) {
      showToast('error', 'Failed to load settings', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const toggleWorkingDay = (day: number) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const handleSaveOrg = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await operationsService.updateOrgSettings({
        timezone,
        settings: {
          workingDays,
          graceMinutes: Number(graceMinutes),
          lateThresholdMinutes: Number(lateThresholdMinutes),
          halfDayThresholdMinutes: Number(halfDayThresholdMinutes),
          standardWorkMinutes: Number(standardWorkMinutes),
          defaultBreakMinutes: Number(defaultBreakMinutes),
          attendanceCutoffTime,
          requireCheckOut,
          allowMultipleShifts,
        },
      });
      showToast('success', 'Organization business rules updated');
    } catch (err) {
      showToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateLocation = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await operationsService.createLocation({
        name: locName,
        code: locCode,
        ...(locAddress ? { address: locAddress } : {}),
        radiusMeters: Number(locRadius),
      });
      showToast('success', 'Location added');
      setLocModalOpen(false);
      setLocName('');
      setLocCode('');
      setLocAddress('');
      await loadSettings();
    } catch (err) {
      showToast('error', 'Failed to add location', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteLocation = async (id: string) => {
    try {
      await operationsService.deleteLocation(id);
      showToast('success', 'Location removed');
      await loadSettings();
    } catch (err) {
      showToast('error', 'Remove failed', err instanceof Error ? err.message : undefined);
    }
  };

  const locationColumns: Column<LocationItem>[] = [
    { key: 'code', header: 'Code', render: (l) => <Badge variant="navy">{l.code}</Badge> },
    {
      key: 'name',
      header: 'Location',
      render: (l) => (
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-brand-blue" />
          <span className="font-semibold">{l.name}</span>
        </div>
      ),
    },
    { key: 'address', header: 'Address', render: (l) => l.address ?? '—' },
    { key: 'radius', header: 'Geofence Radius', render: (l) => `${l.radiusMeters} m` },
    {
      key: 'actions',
      header: 'Actions',
      render: (l) => (
        <Button variant="ghost" size="sm" onClick={() => void handleDeleteLocation(l.id)}>
          <Trash2 className="h-3.5 w-3.5 text-red-600" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Settings"
        description="Configure timezone, attendance business rules, and check-in locations."
        badge={<Badge variant="teal">{plan} Plan</Badge>}
      />

      {joinCode && (
        <Card padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Employee / Student Join Code & Invite Link
              </p>
              <p className="mt-1 text-sm font-semibold text-brand-navy">
                Code: <Badge variant="blue">{joinCode}</Badge>{' '}
                <span className="ml-2 text-xs font-normal text-slate-500">
                  {window.location.origin}/auth/join?code={joinCode}
                </span>
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void navigator.clipboard?.writeText(
                  `${window.location.origin}/auth/join?code=${joinCode}`
                );
                showToast('success', 'Invite link copied');
              }}
            >
              Copy Invite Link
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader
          title={orgName || 'Attendance Business Rules'}
          description="Applied automatically during check-in, check-out, and QR verification."
        />
        <form onSubmit={(e) => void handleSaveOrg(e)} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Organization Timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              disabled={loading}
              required
            />
            <Input
              label="Attendance Cutoff Time"
              type="time"
              value={attendanceCutoffTime}
              onChange={(e) => setAttendanceCutoffTime(e.target.value)}
              disabled={loading}
              required
            />
            <Input
              label="Grace Period (minutes)"
              type="number"
              min={0}
              max={180}
              value={graceMinutes}
              onChange={(e) => setGraceMinutes(e.target.value)}
              disabled={loading}
              required
            />
            <Input
              label="Late Threshold (minutes)"
              type="number"
              min={0}
              max={180}
              value={lateThresholdMinutes}
              onChange={(e) => setLateThresholdMinutes(e.target.value)}
              disabled={loading}
              required
            />
            <Input
              label="Half-Day Threshold (minutes)"
              type="number"
              min={30}
              max={720}
              value={halfDayThresholdMinutes}
              onChange={(e) => setHalfDayThresholdMinutes(e.target.value)}
              disabled={loading}
              required
            />
            <Input
              label="Standard Workday (minutes)"
              type="number"
              min={60}
              max={960}
              value={standardWorkMinutes}
              onChange={(e) => setStandardWorkMinutes(e.target.value)}
              disabled={loading}
              required
            />
            <Input
              label="Default Break (minutes)"
              type="number"
              min={0}
              max={240}
              value={defaultBreakMinutes}
              onChange={(e) => setDefaultBreakMinutes(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-brand-navy">Working Days</p>
            <div className="flex flex-wrap gap-2">
              {DAY_LABELS.map((d) => {
                const active = workingDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleWorkingDay(d.value)}
                    className={`rounded-control border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-brand-blue bg-brand-blue text-brand-white'
                        : 'border-surface-border bg-brand-white text-slate-600 hover:bg-surface-muted'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-brand-navy">
              <input
                type="checkbox"
                checked={requireCheckOut}
                onChange={(e) => setRequireCheckOut(e.target.checked)}
                className="rounded border-surface-border text-brand-blue"
              />
              <span>Require Check-Out</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-brand-navy">
              <input
                type="checkbox"
                checked={allowMultipleShifts}
                onChange={(e) => setAllowMultipleShifts(e.target.checked)}
                className="rounded border-surface-border text-brand-blue"
              />
              <span>Allow Multiple Shifts Per Day</span>
            </label>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              isLoading={saving}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save Business Rules
            </Button>
          </div>
        </form>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-brand-navy">Check-In Locations</h2>
          <Button
            size="sm"
            onClick={() => setLocModalOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Location
          </Button>
        </div>

        <DataTable
          columns={locationColumns}
          data={locations}
          keyExtractor={(l) => l.id}
          isLoading={loading}
        />
      </div>

      <Modal isOpen={locModalOpen} onClose={() => setLocModalOpen(false)} title="Add Location">
        <form onSubmit={(e) => void handleCreateLocation(e)} className="space-y-4">
          <Input label="Location Name" value={locName} onChange={(e) => setLocName(e.target.value)} required />
          <Input label="Code" value={locCode} onChange={(e) => setLocCode(e.target.value)} required />
          <Input label="Address" value={locAddress} onChange={(e) => setLocAddress(e.target.value)} />
          <Input
            label="Geofence Radius (meters)"
            type="number"
            min={10}
            max={10000}
            value={locRadius}
            onChange={(e) => setLocRadius(e.target.value)}
            required
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setLocModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Location</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
