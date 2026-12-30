import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Html5Qrcode, type CameraDevice } from 'html5-qrcode';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  PageHeader,
  Select,
  Spinner,
} from '@/components/ui';
import { ApiClientError } from '@/services/apiClient';
import { attendanceService } from '@/services/attendanceService';
import { faceService } from '@/services/faceService';
import type { AttendanceRecord } from '@/types/domain';

type ScanState =
  | { status: 'idle' }
  | { status: 'scanning' }
  | { status: 'verifying' }
  | { status: 'success'; record: AttendanceRecord }
  | { status: 'duplicate'; message: string }
  | { status: 'expired'; message: string }
  | { status: 'invalid'; message: string }
  | { status: 'camera_unavailable'; message: string };

const SCANNER_ELEMENT_ID = 'qr-attend-camera-reader';
const FILE_SCANNER_ELEMENT_ID = 'qr-attend-file-reader';

function extractToken(raw: string): string {
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    const paramToken = parsed.searchParams.get('token');
    if (paramToken) return paramToken.trim();
  } catch {
    // Not a URL; treat as raw token
  }
  return trimmed;
}

export function ScannerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [scanState, setScanState] = useState<ScanState>({ status: 'idle' });
  const [manualToken, setManualToken] = useState('');
  const [useGeolocation, setUseGeolocation] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isRunningRef = useRef(false);
  const isProcessingRef = useRef(false);
  const urlTokenHandledRef = useRef(false);
  const useGeolocationRef = useRef(useGeolocation);
  useGeolocationRef.current = useGeolocation;

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    scannerRef.current = null;
    try {
      if (isRunningRef.current) {
        isRunningRef.current = false;
        await scanner.stop();
      }
      scanner.clear();
    } catch {
      // Ignore cleanup errors if stream already stopped
    }
  }, []);

  const getOptionalCoords = useCallback(async (): Promise<{
    latitude?: number;
    longitude?: number;
  }> => {
    if (!useGeolocationRef.current || !('geolocation' in navigator)) return {};
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          }),
        () => resolve({}),
        { timeout: 4000, maximumAge: 30000 }
      );
    });
  }, []);

  const submitToken = useCallback(
    async (token: string) => {
      if (isProcessingRef.current) return;
      isProcessingRef.current = true;
      setScanState({ status: 'verifying' });
      await stopScanner();

      try {
        const coords = await getOptionalCoords();
        const res = await attendanceService.verifyQrScan({
          token: extractToken(token),
          ...coords,
        });
        setScanState({ status: 'success', record: res.data });
      } catch (err) {
        if (err instanceof ApiClientError) {
          if (err.code === 'FACE_VERIFICATION_REQUIRED') {
            try {
              const coords = await getOptionalCoords();
              const faceSessionRes = await faceService.validateQrForFace({
                token: extractToken(token),
                ...coords,
              });
              navigate('/dashboard/face/verify', {
                replace: true,
                state: { faceSession: faceSessionRes.data },
              });
              return;
            } catch (faceErr) {
              setScanState({
                status: 'invalid',
                message:
                  faceErr instanceof ApiClientError
                    ? faceErr.message
                    : 'Unable to start face verification session.',
              });
              return;
            }
          }
          if (err.code === 'DUPLICATE_ATTENDANCE') {
            setScanState({ status: 'duplicate', message: err.message });
          } else if (err.code === 'QR_EXPIRED' || err.code === 'QR_REPLAY_OR_USED') {
            setScanState({ status: 'expired', message: err.message });
          } else {
            setScanState({ status: 'invalid', message: err.message });
          }
        } else {
          setScanState({
            status: 'invalid',
            message: 'Unable to verify QR code. Please try again.',
          });
        }
      } finally {
        isProcessingRef.current = false;
      }
    },
    [getOptionalCoords, navigate, stopScanner]
  );

  const startScanner = useCallback(
    async (cameraId: string) => {
      if (!cameraId) return;
      await stopScanner();
      isProcessingRef.current = false;
      setScanState({ status: 'scanning' });

      // Wait for React to render the visible viewport before Html5Qrcode measures it
      await new Promise((resolve) => requestAnimationFrame(resolve));

      const container = document.getElementById(SCANNER_ELEMENT_ID);
      if (!container) return;

      try {
        const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
        scannerRef.current = scanner;

        await scanner.start(
          cameraId,
          {
            fps: 10,
            qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
              const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
              const size = Math.max(160, Math.floor(minEdge * 0.72));
              return { width: size, height: size };
            },
          },
          (decodedText: string) => {
            void submitToken(decodedText);
          },
          () => {
            // Ignore per-frame decode misses while scanning
          }
        );
        isRunningRef.current = true;
      } catch (err) {
        isRunningRef.current = false;
        setScanState({
          status: 'camera_unavailable',
          message:
            err instanceof Error
              ? err.message
              : 'Camera permission denied or camera unavailable.',
        });
      }
    },
    [stopScanner, submitToken]
  );

  useEffect(() => {
    const urlToken = searchParams.get('token');
    if (urlToken) {
      urlTokenHandledRef.current = true;
      setSearchParams({}, { replace: true });
      void submitToken(urlToken);
      return;
    }

    if (urlTokenHandledRef.current) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const devices = await Html5Qrcode.getCameras();
        if (cancelled) return;
        if (devices.length === 0) {
          setScanState({
            status: 'camera_unavailable',
            message: 'No camera devices were detected on this browser.',
          });
          return;
        }
        setCameras(devices);
        const backCamera =
          devices.find((d: CameraDevice) =>
            /back|rear|environment/i.test(d.label)
          ) ?? devices[0];
        setSelectedCameraId(backCamera.id);
        await startScanner(backCamera.id);
      } catch (err) {
        if (cancelled) return;
        setScanState({
          status: 'camera_unavailable',
          message:
            err instanceof Error
              ? err.message
              : 'Camera access was denied. Use the manual token fallback below.',
        });
      }
    })();

    return () => {
      cancelled = true;
      void stopScanner();
    };
  }, [searchParams, setSearchParams, startScanner, stopScanner, submitToken]);

  const handleCameraChange = async (newCameraId: string) => {
    setSelectedCameraId(newCameraId);
    await startScanner(newCameraId);
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    await submitToken(manualToken);
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    await stopScanner();
    try {
      const fileScanner = new Html5Qrcode(FILE_SCANNER_ELEMENT_ID);
      const decodedText = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      await submitToken(decodedText);
    } catch {
      setScanState({
        status: 'invalid',
        message: 'Could not detect a valid QR code in the uploaded image.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="QR Attendance Scanner"
        description="Scan a static location QR or live rotating dynamic QR to check in."
        badge={<Badge variant="teal">Camera & Fallback</Badge>}
      />

      <Card>
        <CardHeader
          title="Camera Scanner"
          description="Select a camera and point it at the attendance QR code."
          action={
            cameras.length > 0 && (
              <Select
                aria-label="Select camera"
                value={selectedCameraId}
                onChange={(e) => void handleCameraChange(e.target.value)}
                options={cameras.map((c) => ({
                  label: c.label || `Camera ${c.id.slice(0, 6)}`,
                  value: c.id,
                }))}
                className="w-52"
              />
            )
          }
        />

        <div className="mb-4 flex items-center justify-between rounded-control border border-surface-border bg-surface-muted px-3 py-2 text-xs text-slate-600">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={useGeolocation}
              onChange={(e) => setUseGeolocation(e.target.checked)}
              className="rounded border-surface-border text-brand-blue"
            />
            <MapPin className="h-3.5 w-3.5 text-brand-blue" />
            <span>Include optional location coordinates (if required by geofence)</span>
          </label>
          {scanState.status === 'scanning' && (
            <Badge variant="blue">
              <Camera className="h-3 w-3" /> Scanning...
            </Badge>
          )}
        </div>

        {/* Hidden element dedicated to image-file QR decoding */}
        <div id={FILE_SCANNER_ELEMENT_ID} className="hidden" />

        {/* Camera Viewport */}
        <div
          id={SCANNER_ELEMENT_ID}
          className={`mx-auto w-full max-w-md overflow-hidden rounded-card border border-surface-border bg-brand-navy/5 ${
            scanState.status === 'scanning' ? 'min-h-[280px]' : 'hidden'
          }`}
        />

        {/* Verifying State */}
        {scanState.status === 'verifying' && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Spinner size="lg" className="text-brand-blue" />
            <p className="mt-3 text-sm font-medium text-brand-navy">
              Verifying QR credential with server...
            </p>
          </div>
        )}

        {/* Success State */}
        {scanState.status === 'success' && (
          <div className="flex flex-col items-center justify-center rounded-card border border-teal-200 bg-brand-teal-soft/50 p-8 text-center">
            <CheckCircle2 className="h-12 w-12 text-brand-teal" />
            <h3 className="mt-3 text-lg font-bold text-brand-navy">
              Attendance Recorded
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Checked in at{' '}
              {scanState.record.checkInAt
                ? new Date(scanState.record.checkInAt).toLocaleTimeString()
                : 'now'}
              {scanState.record.location
                ? ` • ${scanState.record.location.name}`
                : ''}
            </p>
            <Button
              className="mt-5"
              variant="outline"
              onClick={() => void startScanner(selectedCameraId)}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Scan Another
            </Button>
          </div>
        )}

        {/* Duplicate Scan State */}
        {scanState.status === 'duplicate' && (
          <div className="flex flex-col items-center justify-center rounded-card border border-amber-200 bg-brand-amber-soft/60 p-8 text-center">
            <ShieldAlert className="h-12 w-12 text-brand-amber" />
            <h3 className="mt-3 text-lg font-bold text-brand-navy">Already Checked In</h3>
            <p className="mt-1 text-sm text-slate-600">{scanState.message}</p>
            <Button
              className="mt-5"
              variant="outline"
              onClick={() => void startScanner(selectedCameraId)}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Retry Scanner
            </Button>
          </div>
        )}

        {/* Expired QR State */}
        {scanState.status === 'expired' && (
          <div className="flex flex-col items-center justify-center rounded-card border border-amber-200 bg-brand-amber-soft/60 p-8 text-center">
            <Clock className="h-12 w-12 text-brand-amber" />
            <h3 className="mt-3 text-lg font-bold text-brand-navy">QR Code Expired</h3>
            <p className="mt-1 text-sm text-slate-600">{scanState.message}</p>
            <Button
              className="mt-5"
              variant="primary"
              onClick={() => void startScanner(selectedCameraId)}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Manual Retry
            </Button>
          </div>
        )}

        {/* Invalid / Revoked QR State */}
        {scanState.status === 'invalid' && (
          <div className="flex flex-col items-center justify-center rounded-card border border-red-200 bg-red-50 p-8 text-center">
            <AlertCircle className="h-12 w-12 text-red-600" />
            <h3 className="mt-3 text-lg font-bold text-brand-navy">Invalid QR Code</h3>
            <p className="mt-1 text-sm text-red-700">{scanState.message}</p>
            <Button
              className="mt-5"
              variant="primary"
              onClick={() => void startScanner(selectedCameraId)}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Manual Retry
            </Button>
          </div>
        )}

        {/* Camera Unavailable State */}
        {scanState.status === 'camera_unavailable' && (
          <div className="flex flex-col items-center justify-center rounded-card border border-surface-border bg-surface-muted p-8 text-center">
            <CameraOff className="h-12 w-12 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-brand-navy">
              Camera Unavailable
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-500">{scanState.message}</p>
            {selectedCameraId && (
              <Button
                className="mt-4"
                variant="outline"
                size="sm"
                onClick={() => void startScanner(selectedCameraId)}
                leftIcon={<RefreshCw className="h-4 w-4" />}
              >
                Retry Camera Access
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Manual Token & Image Fallback */}
      <Card>
        <CardHeader
          title="Manual Fallback & Image Scan"
          description="Upload a QR image or enter the QR token manually if camera access is unavailable."
          action={
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-control border border-surface-border bg-brand-white px-3 py-1.5 text-xs font-medium text-brand-navy hover:bg-surface-muted">
              <Upload className="h-3.5 w-3.5 text-brand-blue" />
              <span>Scan QR Image</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleFileUpload(e.target.files?.[0])}
              />
            </label>
          }
        />
        <form onSubmit={(e) => void handleManualSubmit(e)} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Input
              aria-label="Manual QR token"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="Paste QR token or challenge token"
              required
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            leftIcon={<KeyRound className="h-4 w-4" />}
          >
            Verify Token
          </Button>
        </form>
      </Card>
    </div>
  );
}
