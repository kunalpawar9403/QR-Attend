import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { AlertCircle, ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, PageHeader, Select, Spinner } from '@/components/ui';
import { ApiClientError } from '@/services/apiClient';
import { attendanceService } from '@/services/attendanceService';
import type { QrChallengeItem } from '@/types/domain';

export function QrDisplayPage() {
  const { id } = useParams<{ id: string }>();
  const [challenge, setChallenge] = useState<QrChallengeItem | null>(null);
  const [ttlSeconds, setTtlSeconds] = useState(45);
  const [secondsRemaining, setSecondsRemaining] = useState(45);
  const [loading, setLoading] = useState(true);
  const [stoppedReason, setStoppedReason] = useState<string | null>(null);

  const fetchChallenge = useCallback(
    async (ttl: number) => {
      if (!id) return;
      try {
        const res = await attendanceService.createQrChallenge(id, ttl);
        setChallenge(res.data);
        setSecondsRemaining(ttl);
        setStoppedReason(null);
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Unable to issue dynamic QR challenge';
        setStoppedReason(msg);
        setChallenge(null);
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    void fetchChallenge(ttlSeconds);
  }, [fetchChallenge, ttlSeconds]);

  // Auto-refresh timer; stops automatically on unmount or when stoppedReason is set
  useEffect(() => {
    if (!id || stoppedReason) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          void fetchChallenge(ttlSeconds);
          return ttlSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [id, ttlSeconds, stoppedReason, fetchChallenge]);

  const progressPct = Math.max(0, Math.min(100, (secondsRemaining / ttlSeconds) * 100));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Live Dynamic QR Display"
        description="One-time cryptographic challenges rotate automatically. Permanent credentials are never exposed."
        badge={
          <Badge variant="teal">
            <ShieldCheck className="h-3 w-3" /> Dynamic Only
          </Badge>
        }
        actions={
          <Link to="/dashboard/qr">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to QR List
            </Button>
          </Link>
        }
      />

      <Card padding="lg" className="flex flex-col items-center text-center">
        {loading ? (
          <div className="flex flex-col items-center py-16">
            <Spinner size="lg" className="text-brand-blue" />
            <p className="mt-3 text-sm text-slate-500">Issuing secure challenge...</p>
          </div>
        ) : stoppedReason ? (
          <div className="flex flex-col items-center py-12">
            <AlertCircle className="h-12 w-12 text-red-600" />
            <h2 className="mt-3 text-lg font-bold text-brand-navy">
              Dynamic QR Display Stopped
            </h2>
            <p className="mt-1 max-w-md text-sm text-red-700">{stoppedReason}</p>
            <Button
              className="mt-5"
              onClick={() => {
                setLoading(true);
                void fetchChallenge(ttlSeconds);
              }}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Retry
            </Button>
          </div>
        ) : challenge ? (
          <>
            <div className="rounded-card border border-surface-border bg-brand-white p-6 shadow-card">
              <QRCodeSVG
                value={`${window.location.origin}/dashboard/scanner?token=${encodeURIComponent(
                  challenge.challengeToken
                )}`}
                size={280}
                fgColor="#14213D"
                bgColor="#FFFFFF"
                marginSize={4}
              />
            </div>

            <div className="mt-5 w-full max-w-xs space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-brand-navy">
                <span>Next rotation in</span>
                <Badge variant="teal">{secondsRemaining}s</Badge>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full bg-brand-teal transition-all duration-1000"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Select
                aria-label="Rotation interval"
                value={String(ttlSeconds)}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setTtlSeconds(next);
                  void fetchChallenge(next);
                }}
                options={[
                  { label: '30 seconds', value: '30' },
                  { label: '45 seconds', value: '45' },
                  { label: '60 seconds', value: '60' },
                ]}
                className="w-36"
              />
              <Button
                variant="primary"
                size="sm"
                onClick={() => void fetchChallenge(ttlSeconds)}
                leftIcon={<RefreshCw className="h-4 w-4" />}
              >
                Rotate Now
              </Button>
            </div>
          </>
        ) : null}
      </Card>
    </div>
  );
}
