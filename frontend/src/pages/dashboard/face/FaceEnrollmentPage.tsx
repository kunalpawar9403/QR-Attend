import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileCheck2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { FaceCameraCapture } from '@/components/face/FaceCameraCapture';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  PageHeader,
  Spinner,
} from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { ApiClientError } from '@/services/apiClient';
import { faceService } from '@/services/faceService';
import type { FaceEnrollmentStatusResponse } from '@/types/face';

export function FaceEnrollmentPage() {
  const { showToast } = useToast();
  const [statusData, setStatusData] = useState<FaceEnrollmentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepted, setAccepted] = useState(false);
  const [isMinor, setIsMinor] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [submittingConsent, setSubmittingConsent] = useState(false);
  const [submittingSamples, setSubmittingSamples] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await faceService.getEnrollmentStatus();
      setStatusData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load enrollment status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleRecordConsent = async () => {
    setError(null);
    setSubmittingConsent(true);
    try {
      await faceService.startEnrollment({
        consentVersion: '2026.1',
        accepted: true,
        isMinor,
        ...(isMinor ? { guardianName, guardianEmail } : {}),
      });
      showToast('success', 'Biometric consent recorded');
      await loadStatus();
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Failed to record consent';
      setError(msg);
    } finally {
      setSubmittingConsent(false);
    }
  };

  const handleCompleteEnrollment = async (framesBase64: string[]) => {
    setError(null);
    setSubmittingSamples(true);
    try {
      await faceService.completeEnrollment({ samplesBase64: framesBase64 });
      showToast('success', 'Face enrollment completed');
      await loadStatus();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to complete face enrollment';
      setError(msg);
      showToast('error', 'Enrollment failed', msg);
    } finally {
      setSubmittingSamples(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  const status = statusData?.status ?? 'NOT_ENROLLED';
  const hasActiveConsent = Boolean(statusData?.activeConsent);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Face Enrollment"
        description="Enroll your facial biometric template for QR + Face attendance verification."
        actions={
          <Link to="/dashboard/face/consent">
            <Button variant="outline" size="sm">
              Manage Consent &amp; Deletion
            </Button>
          </Link>
        }
      />

      {error ? (
        <div className="flex items-start gap-2 rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Privacy & Consent Card */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Biometric Privacy Notice &amp; Consent"
            description="Read carefully before capturing facial samples"
          />

          <div className="space-y-3 text-xs leading-relaxed text-slate-600">
            <p>
              <strong>Current Status:</strong>{' '}
              <Badge
                variant={
                  status === 'ACTIVE'
                    ? 'teal'
                    : 'amber'
                }
              >
                {status.replace('_', ' ')}
              </Badge>
            </p>
            <p>
              <strong>Processing:</strong> Your camera samples are converted into a
              mathematical face template solely for 1:1 attendance verification after
              scanning your organization&apos;s QR code. Raw images are not retained.
            </p>
            <p>
              <strong>Security &amp; Retention:</strong> Templates are encrypted using
              AES-256-GCM and isolated to your organization. You may withdraw consent
              and delete your biometric template at any time.
            </p>
            <p>
              <strong>Alternative Method:</strong> If you decline biometric enrollment,
              contact your administrator for the authorized alternative attendance process.
            </p>
          </div>

          {!hasActiveConsent ? (
            <div className="mt-5 space-y-4 border-t border-surface-border pt-4">
              {statusData?.requiresGuardianConsentForMinors ? (
                <div className="space-y-3 rounded-control border border-amber-200 bg-brand-amber-soft p-3">
                  <label className="flex items-center gap-2 text-xs font-semibold text-brand-navy">
                    <input
                      type="checkbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                    />
                    <span>Student is a minor (parent/guardian consent required)</span>
                  </label>
                  {isMinor ? (
                    <div className="space-y-2.5">
                      <Input
                        label="Parent / Guardian Full Name"
                        value={guardianName}
                        onChange={(e) => setGuardianName(e.target.value)}
                        required
                      />
                      <Input
                        label="Parent / Guardian Email"
                        type="email"
                        value={guardianEmail}
                        onChange={(e) => setGuardianEmail(e.target.value)}
                        required
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              <label className="flex items-start gap-2.5 text-xs text-brand-navy">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I explicitly consent to biometric template processing for attendance
                  verification (Consent v2026.1).
                </span>
              </label>

              <Button
                variant="primary"
                className="w-full"
                isLoading={submittingConsent}
                disabled={!accepted}
                leftIcon={<FileCheck2 className="h-4 w-4" />}
                onClick={() => void handleRecordConsent()}
              >
                Accept Consent &amp; Continue
              </Button>
            </div>
          ) : (
            <div className="mt-5 flex items-center gap-2 rounded-control border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Active consent recorded (v{statusData?.activeConsent?.consentVersion}).
              </span>
            </div>
          )}
        </Card>

        {/* Camera Capture Card */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Capture Face Samples"
            description="Center your face in good lighting to generate your encrypted template"
          />

          {status === 'ACTIVE' ? (
            <div className="mb-4 flex items-center gap-2 rounded-control border border-teal-200 bg-brand-teal-soft p-3 text-xs text-teal-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-teal" />
              <span>
                Your face enrollment is already active. Re-capturing will replace your
                current encrypted template.
              </span>
            </div>
          ) : null}

          {hasActiveConsent ? (
            <FaceCameraCapture
              frameCount={3}
              captureLabel="Capture &amp; Enroll Face"
              isSubmitting={submittingSamples}
              onCaptureFrames={handleCompleteEnrollment}
            />
          ) : (
            <div className="rounded-card border border-dashed border-surface-border bg-surface-muted p-8 text-center text-sm text-slate-500">
              Please review the privacy notice and accept biometric consent first to
              unlock camera capture.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
