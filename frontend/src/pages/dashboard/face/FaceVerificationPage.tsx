import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { FaceCameraCapture } from '@/components/face/FaceCameraCapture';
import { Badge, Button, Card, CardHeader, Input, PageHeader } from '@/components/ui';
import { ApiClientError } from '@/services/apiClient';
import { faceService } from '@/services/faceService';
import type { ValidateQrForFaceResponse, VerifyFaceAttendanceResponse } from '@/types/face';

function formatLivenessInstruction(action: string): string {
  switch (action) {
    case 'SLIGHT_HEAD_TURN_LEFT':
      return 'Look straight at the camera, then slightly turn your head left.';
    case 'SLIGHT_HEAD_TURN_RIGHT':
      return 'Look straight at the camera, then slightly turn your head right.';
    default:
      return 'Center your face in the frame and blink naturally.';
  }
}

export function FaceVerificationPage() {
  const location = useLocation();
  const initialSession =
    (location.state as { faceSession?: ValidateQrForFaceResponse } | null)?.faceSession ??
    null;

  const [sessionData, setSessionData] = useState<ValidateQrForFaceResponse | null>(
    initialSession
  );
  const [qrTokenInput, setQrTokenInput] = useState('');
  const [validatingQr, setValidatingQr] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerifyFaceAttendanceResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleValidateQr = async () => {
    if (!qrTokenInput.trim()) return;
    setErrorMessage(null);
    setResult(null);
    setValidatingQr(true);
    try {
      const res = await faceService.validateQrForFace({ token: qrTokenInput.trim() });
      setSessionData(res.data);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to validate QR code for face verification.'
      );
    } finally {
      setValidatingQr(false);
    }
  };

  const handleVerifyFace = async (framesBase64: string[]) => {
    if (!sessionData) return;
    setErrorMessage(null);
    setVerifying(true);
    try {
      const res = await faceService.verifyFaceAttendance({
        verificationSessionId: sessionData.verificationSession.id,
        nonce: sessionData.verificationSession.nonce,
        submittedChallengeNonce:
          sessionData.verificationSession.livenessChallenge.nonce,
        framesBase64,
      });
      setResult(res.data);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Face verification unsuccessful. Please try again or use the authorized alternative attendance process.'
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="QR + Face Verification"
        description="Complete biometric identity verification to record your attendance."
        actions={
          <Link to="/dashboard/scanner">
            <Button variant="outline" size="sm">
              Back to QR Scanner
            </Button>
          </Link>
        }
      />

      {result ? (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-brand-navy">
              Face verified. Attendance recorded successfully.
            </h2>
            <p className="text-sm text-slate-600">
              Recorded at{' '}
              {result.record.checkOutAt
                ? new Date(result.record.checkOutAt).toLocaleTimeString()
                : result.record.checkInAt
                  ? new Date(result.record.checkInAt).toLocaleTimeString()
                  : 'server time'}
              .
            </p>
            <div className="flex gap-3 pt-2">
              <Link to="/dashboard/attendance">
                <Button variant="primary" size="sm">
                  View Attendance
                </Button>
              </Link>
              <Link to="/dashboard/scanner">
                <Button variant="outline" size="sm">
                  Done
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      ) : !sessionData ? (
        <Card>
          <CardHeader
            title="Step 1: Validate Organization QR Token"
            description="Scan a QR code on the Scanner page or paste a valid QR token below"
          />
          {errorMessage ? (
            <div className="mb-4 flex items-start gap-2 rounded-control border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="QR Token"
                value={qrTokenInput}
                onChange={(e) => setQrTokenInput(e.target.value)}
                placeholder="Paste QR token or scan from QR Scanner"
              />
            </div>
            <Button
              variant="primary"
              isLoading={validatingQr}
              onClick={() => void handleValidateQr()}
            >
              Start Face Session
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader title="Verification Session" />
            <div className="space-y-3 text-xs text-slate-600">
              <p>
                <strong>QR Location:</strong> {sessionData.qrLabel}
                {sessionData.locationName ? ` (${sessionData.locationName})` : ''}
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-brand-blue" />
                <span>
                  Expires at{' '}
                  {new Date(
                    sessionData.verificationSession.expiresAt
                  ).toLocaleTimeString()}
                </span>
              </p>
              <p>
                <strong>Max Attempts:</strong>{' '}
                {sessionData.verificationSession.maxAttempts}
              </p>
              <div className="pt-1">
                <Badge
                  variant={
                    sessionData.padProtectionLevel === 'INTERNAL_PAD_V1'
                      ? 'teal'
                      : 'amber'
                  }
                >
                  {sessionData.padProtectionLevel === 'INTERNAL_PAD_V1'
                    ? 'PAD Service Active'
                    : 'Limited Prototype PAD'}
                </Badge>
              </div>
              {sessionData.padProtectionLevel === 'LIMITED_PROTOTYPE' ? (
                <p className="rounded-control border border-amber-200 bg-brand-amber-soft p-2.5 text-[11px] text-amber-900">
                  Note: Server is running in limited prototype PAD mode. Configure an
                  internal PAD inference service for production anti-spoofing.
                </p>
              ) : null}
              <div className="border-t border-surface-border pt-3">
                <p className="font-semibold text-brand-navy">Alternative Method</p>
                <p className="mt-1">
                  If camera or face verification fails, contact your administrator or
                  submit an authorized attendance request.
                </p>
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader
              title="Step 2: Live Face Verification"
              description="Complete the liveness prompt and capture to mark attendance"
            />

            {errorMessage ? (
              <div className="mb-4 flex items-start justify-between gap-3 rounded-control border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => setErrorMessage(null)}
                >
                  Retry
                </Button>
              </div>
            ) : null}

            <FaceCameraCapture
              frameCount={2}
              captureLabel="Verify Face &amp; Mark Attendance"
              isSubmitting={verifying}
              challengeInstruction={formatLivenessInstruction(
                sessionData.verificationSession.livenessChallenge.action
              )}
              onCaptureFrames={handleVerifyFace}
            />

            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-brand-teal" />
              <span>
                1:1 identity verification against your encrypted enrollment template.
              </span>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
