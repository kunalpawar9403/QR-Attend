import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, UserX } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  PageHeader,
  Spinner,
} from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { faceService } from '@/services/faceService';
import { operationsService } from '@/services/operationsService';
import type { FaceEnrollmentRecord, FaceSystemHealth } from '@/types/face';

export function FaceEnrollmentManagementPage() {
  const { showToast } = useToast();
  const [enrollments, setEnrollments] = useState<FaceEnrollmentRecord[]>([]);
  const [health, setHealth] = useState<FaceSystemHealth | null>(null);
  const [qrFaceRequired, setQrFaceRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingPolicy, setSavingPolicy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [enrollRes, healthRes, settingsRes] = await Promise.all([
        faceService.listEnrollments({ page: 1, limit: 50 }),
        faceService.getSystemHealth(),
        operationsService.getOrgSettings(),
      ]);
      setEnrollments(enrollRes.data);
      setHealth(healthRes.data);
      const settingsObj = (settingsRes.data.settings as Record<string, unknown>) ?? {};
      setQrFaceRequired(Boolean(settingsObj.qrFaceRequired));
    } catch (err) {
      showToast(
        'error',
        'Unable to load face management data',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleTogglePolicy = async () => {
    setSavingPolicy(true);
    try {
      const next = !qrFaceRequired;
      const currentSettingsRes = await operationsService.getOrgSettings();
      const merged = {
        ...((currentSettingsRes.data.settings as Record<string, unknown>) ?? {}),
        qrFaceRequired: next,
      };
      await operationsService.updateOrgSettings({ settings: merged });
      setQrFaceRequired(next);
      showToast(
        'success',
        next
          ? 'QR + Face Verification enabled for organization'
          : 'Switched back to QR-only attendance mode'
      );
    } catch (err) {
      showToast(
        'error',
        'Failed to update policy',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleRevoke = async (userId?: string) => {
    if (!userId) return;
    try {
      await faceService.revokeEnrollment({
        userId,
        reason: 'Revoked by organization administrator',
      });
      showToast('success', 'Face enrollment revoked');
      await loadAll();
    } catch (err) {
      showToast(
        'error',
        'Revocation failed',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Biometric Policy &amp; Enrollment Management"
        description="Configure QR + Face enforcement, inspect provider health, and manage enrollment status."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Policy Toggle Card */}
        <Card>
          <CardHeader
            title="Organization Attendance Mode"
            description="Enforce QR + Face verification on all attendance scans"
          />
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-brand-navy">
                Require Face Verification After QR Scan
              </p>
              <p className="text-xs text-slate-500">
                When enabled, direct QR-only verification is blocked on the server.
              </p>
            </div>
            <Button
              variant={qrFaceRequired ? 'secondary' : 'primary'}
              isLoading={savingPolicy}
              onClick={() => void handleTogglePolicy()}
            >
              {qrFaceRequired ? 'Disable QR + Face' : 'Enable QR + Face'}
            </Button>
          </div>
        </Card>

        {/* System Health Card */}
        <Card>
          <CardHeader
            title="Face Inference &amp; PAD Service Health"
            description="Internal microservice and encryption key readiness"
          />
          {health ? (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-control border border-surface-border p-3">
                <p className="text-slate-500">Inference Service</p>
                <div className="mt-1 flex items-center gap-1.5 font-semibold text-brand-navy">
                  {health.serviceAvailable ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                  )}
                  <span>{health.serviceAvailable ? 'Connected' : 'Not Configured'}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">{health.serviceDetail}</p>
              </div>
              <div className="rounded-control border border-surface-border p-3">
                <p className="text-slate-500">PAD &amp; Encryption</p>
                <p className="mt-1 font-semibold text-brand-navy">
                  {health.padProtectionLevel}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  AES-256-GCM Key:{' '}
                  {health.encryptionKeyConfigured ? 'Configured' : 'Missing'} (
                  {health.encryptionKeyVersion})
                </p>
              </div>
            </div>
          ) : null}
        </Card>
      </div>

      {/* Enrollments Table */}
      <Card>
        <CardHeader
          title="Member Face Enrollments"
          description="Raw biometric templates are encrypted and never accessible to administrators"
        />
        {enrollments.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No member face enrollments found yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Model</th>
                  <th className="py-2.5 pr-4">Enrolled</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {enrollments.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-brand-navy">
                        {item.user
                          ? `${item.user.firstName} ${item.user.lastName}`
                          : item.userId}
                      </p>
                      <p className="text-xs text-slate-500">{item.user?.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge
                        variant={
                          item.status === 'ACTIVE'
                            ? 'teal'
                            : item.status === 'REVOKED'
                              ? 'neutral'
                              : 'amber'
                        }
                      >
                        {item.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {item.modelVersion}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {item.enrolledAt
                        ? new Date(item.enrolledAt).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="py-3 text-right">
                      {item.status === 'ACTIVE' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<UserX className="h-3.5 w-3.5" />}
                          onClick={() => void handleRevoke(item.userId)}
                        >
                          Revoke
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
