import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Trash2, AlertTriangle } from 'lucide-react';
import { Badge, Button, Card, CardHeader, PageHeader, Spinner } from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { faceService } from '@/services/faceService';
import type { FaceEnrollmentStatusResponse } from '@/types/face';

export function FaceConsentPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<FaceEnrollmentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await faceService.getEnrollmentStatus();
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleWithdraw = async () => {
    setWithdrawing(true);
    try {
      await faceService.withdrawConsent();
      showToast('success', 'Consent withdrawn and biometric templates deleted');
      await load();
    } catch (err) {
      showToast(
        'error',
        'Withdrawal failed',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setWithdrawing(false);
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
        title="Biometric Consent &amp; Data Rights"
        description="Review your biometric consent, withdraw consent, or request template deletion."
        actions={
          <Link to="/dashboard/face/enroll">
            <Button variant="outline" size="sm">
              Back to Face Enrollment
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Current Consent Status" />
          <div className="space-y-3 text-sm text-slate-600">
            <p>
              Enrollment Status:{' '}
              <Badge variant={data?.status === 'ACTIVE' ? 'teal' : 'neutral'}>
                {data?.status ?? 'NOT_ENROLLED'}
              </Badge>
            </p>
            {data?.activeConsent ? (
              <div className="space-y-1 rounded-control border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <p className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Consent Version: {data.activeConsent.consentVersion}</span>
                </p>
                <p>
                  Consented at:{' '}
                  {new Date(data.activeConsent.consentedAt).toLocaleString()}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No active biometric consent on file.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Withdraw Consent &amp; Delete Templates"
            description="Immediately revokes biometric access and erases encrypted templates"
          />
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-control border border-amber-200 bg-brand-amber-soft p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brand-amber" />
              <span>
                Withdrawing consent removes your encrypted face template and prevents
                further biometric verification. You can still use your organization&apos;s
                authorized alternative attendance process.
              </span>
            </div>

            <Button
              variant="primary"
              className="bg-red-600 hover:bg-red-700"
              leftIcon={<Trash2 className="h-4 w-4" />}
              isLoading={withdrawing}
              disabled={!data?.activeConsent && data?.status !== 'ACTIVE'}
              onClick={() => void handleWithdraw()}
            >
              Withdraw Consent &amp; Delete Biometric Data
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
