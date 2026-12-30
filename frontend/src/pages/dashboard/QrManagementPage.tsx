import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Ban,
  Download,
  ExternalLink,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataTable,
  Input,
  Modal,
  PageHeader,
  Select,
  type Column,
} from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { attendanceService } from '@/services/attendanceService';
import { operationsService } from '@/services/operationsService';
import type { LocationItem, QrChallengeItem, QrCodeItem } from '@/types/domain';

export function QrManagementPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<QrCodeItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [type, setType] = useState<'STATIC_LOCATION' | 'DYNAMIC_SESSION' | 'CHECK_IN_OUT'>(
    'DYNAMIC_SESSION'
  );
  const [locationId, setLocationId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dynamic QR Display & Auto-refresh countdown (30-60s)
  const [activeQr, setActiveQr] = useState<QrCodeItem | null>(null);
  const [challenge, setChallenge] = useState<QrChallengeItem | null>(null);
  const [ttlSeconds, setTtlSeconds] = useState(45);
  const [secondsRemaining, setSecondsRemaining] = useState(45);

  // Print & Download modal
  const [printableQr, setPrintableQr] = useState<QrCodeItem | null>(null);
  const printSvgRef = useRef<HTMLDivElement | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [qrRes, locRes] = await Promise.all([
        attendanceService.listQrCodes({
          page,
          limit: 15,
          ...(search ? { search } : {}),
        }),
        operationsService.listLocations({ limit: 100 }),
      ]);
      setItems(qrRes.data);
      setTotalPages(qrRes.meta.pagination.totalPages);
      setTotalItems(qrRes.meta.pagination.total);
      setLocations(locRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load QR codes');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const issueChallenge = useCallback(
    async (qr: QrCodeItem, ttl: number) => {
      try {
        const res = await attendanceService.createQrChallenge(qr.id, ttl);
        setChallenge(res.data);
        setSecondsRemaining(ttl);
      } catch (err) {
        showToast(
          'error',
          'Failed to issue QR challenge',
          err instanceof Error ? err.message : undefined
        );
      }
    },
    [showToast]
  );

  // Auto-refresh dynamic QR challenge every 30-60 seconds
  useEffect(() => {
    if (!activeQr) return;
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          void issueChallenge(activeQr, ttlSeconds);
          return ttlSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeQr, ttlSeconds, issueChallenge]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await attendanceService.createQrCode({
        label,
        type,
        ...(locationId ? { locationId } : {}),
        ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
      });
      showToast('success', 'QR code generated');
      setCreateOpen(false);
      setLabel('');
      setExpiresAt('');
      await fetchList();
    } catch (err) {
      showToast('error', 'Failed to generate QR', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (qr: QrCodeItem) => {
    try {
      await attendanceService.revokeQrCode(qr.id);
      showToast('info', 'QR code revoked');
      await fetchList();
    } catch (err) {
      showToast('error', 'Revoke failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleRegenerate = async (qr: QrCodeItem) => {
    try {
      await attendanceService.regenerateQrCode(qr.id);
      showToast('success', 'QR credential regenerated');
      await fetchList();
    } catch (err) {
      showToast('error', 'Regenerate failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDelete = async (qr: QrCodeItem) => {
    try {
      await attendanceService.deleteQrCode(qr.id);
      showToast('success', 'QR code deleted');
      await fetchList();
    } catch (err) {
      showToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  const downloadQrSvg = (qr: QrCodeItem) => {
    const svgEl = printSvgRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${qr.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns: Column<QrCodeItem>[] = [
    {
      key: 'label',
      header: 'QR Label',
      render: (q) => (
        <div>
          <p className="font-semibold text-brand-navy">{q.label}</p>
          <p className="text-xs text-slate-500">{q.location?.name ?? 'Any Location'}</p>
        </div>
      ),
    },
    { key: 'type', header: 'Mode', render: (q) => <Badge variant="blue">{q.type}</Badge> },
    {
      key: 'expiresAt',
      header: 'Expiration',
      render: (q) =>
        q.expiresAt ? new Date(q.expiresAt).toLocaleString() : 'No expiration',
    },
    {
      key: 'status',
      header: 'Status',
      render: (q) => (
        <Badge variant={q.isActive ? 'teal' : 'amber'}>
          {q.isActive ? 'Active' : 'Revoked'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (q) => (
        <div className="flex items-center gap-1.5">
          {q.type === 'DYNAMIC_SESSION' && q.isActive && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveQr(q);
                  void issueChallenge(q, ttlSeconds);
                }}
                leftIcon={<QrCode className="h-3.5 w-3.5" />}
              >
                Dynamic Display
              </Button>
              <Link to={`/dashboard/qr/display/${q.id}`}>
                <Button variant="ghost" size="sm" title="Open Full-Screen Dynamic Display">
                  <ExternalLink className="h-3.5 w-3.5 text-brand-blue" />
                </Button>
              </Link>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPrintableQr(q)}
            title="Download / Print QR"
          >
            <Printer className="h-3.5 w-3.5" />
          </Button>
          {q.isActive ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleRevoke(q)}
              title="Revoke QR"
            >
              <Ban className="h-3.5 w-3.5 text-brand-amber" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleRegenerate(q)}
              title="Regenerate QR"
            >
              <RotateCw className="h-3.5 w-3.5 text-brand-teal" />
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => void handleDelete(q)} title="Delete">
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="QR Management"
        description="Static & dynamic QR credentials, revocation, regeneration, and printable sheets."
        actions={
          <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Generate QR Code
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(q) => q.id}
        isLoading={loading}
        error={error}
        onRetry={() => void fetchList()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search QR codes..."
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      {/* Create QR Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Generate QR Code"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <Input
            label="Label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Main Entrance Check-in"
            required
          />
          <Select
            label="QR Type"
            value={type}
            onChange={(e) =>
              setType(e.target.value as 'STATIC_LOCATION' | 'DYNAMIC_SESSION' | 'CHECK_IN_OUT')
            }
            options={[
              { label: 'Dynamic Session (Auto-rotating)', value: 'DYNAMIC_SESSION' },
              { label: 'Static Location', value: 'STATIC_LOCATION' },
              { label: 'Check-In / Check-Out', value: 'CHECK_IN_OUT' },
            ]}
          />
          <Select
            label="Location"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            placeholder="Select Location (optional)"
            options={locations.map((l) => ({ label: `${l.name} (${l.code})`, value: l.id }))}
          />
          <Input
            label="Expiration (optional)"
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Generate
            </Button>
          </div>
        </form>
      </Modal>

      {/* Dynamic QR Display Modal */}
      <Modal
        isOpen={Boolean(activeQr)}
        onClose={() => {
          setActiveQr(null);
          setChallenge(null);
        }}
        title={activeQr ? `Dynamic QR: ${activeQr.label}` : 'Dynamic QR'}
        description="Auto-rotates one-time cryptographic challenge tokens."
      >
        {activeQr && (
          <div className="flex flex-col items-center space-y-4 py-2">
            {challenge ? (
              <div className="rounded-card border border-surface-border bg-brand-white p-5 shadow-card">
                <QRCodeSVG
                  value={`${window.location.origin}/dashboard/scanner?token=${encodeURIComponent(
                    challenge.challengeToken
                  )}`}
                  size={230}
                  fgColor="#14213D"
                  bgColor="#FFFFFF"
                  marginSize={4}
                />
              </div>
            ) : (
              <div className="flex h-[270px] w-[270px] items-center justify-center rounded-card border border-dashed border-surface-border bg-surface-muted text-xs text-slate-500">
                Waiting for dynamic challenge...
              </div>
            )}

            <div className="flex items-center gap-2">
              <Badge variant="teal">Auto-refresh in {secondsRemaining}s</Badge>
            </div>

            <div className="flex items-center gap-3">
              <Select
                aria-label="Rotation interval"
                value={String(ttlSeconds)}
                onChange={(e) => {
                  const nextTtl = Number(e.target.value);
                  setTtlSeconds(nextTtl);
                  void issueChallenge(activeQr, nextTtl);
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
                onClick={() => void issueChallenge(activeQr, ttlSeconds)}
                leftIcon={<RefreshCw className="h-4 w-4" />}
              >
                Rotate Now
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Print & Download QR Modal */}
      <Modal
        isOpen={Boolean(printableQr)}
        onClose={() => setPrintableQr(null)}
        title="Download & Print QR Sheet"
      >
        {printableQr && (
          <Card className="text-center">
            <CardHeader
              title={printableQr.label}
              description={printableQr.location?.name ?? 'Organization Check-In Point'}
            />
            <div ref={printSvgRef} className="my-4 flex justify-center">
              <QRCodeSVG
                value={`${window.location.origin}/dashboard/scanner?token=${encodeURIComponent(
                  printableQr.token
                )}`}
                size={240}
                fgColor="#14213D"
                bgColor="#FFFFFF"
                marginSize={4}
              />
            </div>
            <p className="text-xs text-slate-500">
              Scan with QR Attend web scanner to record attendance
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
              <Button variant="outline" onClick={() => setPrintableQr(null)}>
                Close
              </Button>
              <Button
                variant="outline"
                onClick={() => downloadQrSvg(printableQr)}
                leftIcon={<Download className="h-4 w-4" />}
              >
                Download SVG
              </Button>
              <Button
                variant="primary"
                onClick={() => window.print()}
                leftIcon={<Printer className="h-4 w-4" />}
              >
                Print QR Sheet
              </Button>
            </div>
          </Card>
        )}
      </Modal>
    </div>
  );
}
