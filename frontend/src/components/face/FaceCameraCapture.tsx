import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle2, RefreshCw, AlertTriangle } from 'lucide-react';
import { Badge, Button, Select } from '@/components/ui';
import {
  faceDetectionProvider,
  type FaceDetectionAnalysis,
} from '@/services/face/FaceDetectionProvider';

interface FaceCameraCaptureProps {
  onCaptureFrames: (framesBase64: string[]) => void | Promise<void>;
  frameCount?: number;
  captureLabel?: string;
  isSubmitting?: boolean;
  challengeInstruction?: string;
}

export function FaceCameraCapture({
  onCaptureFrames,
  frameCount = 2,
  captureLabel = 'Capture & Submit',
  isSubmitting = false,
  challengeInstruction,
}: FaceCameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [analysis, setAnalysis] = useState<FaceDetectionAnalysis>({
    faceCount: 0,
    ready: false,
    guidance: 'No face detected.',
    lightingOk: true,
    detectorMode: 'QUALITY_FALLBACK',
  });

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      stopStream();
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Camera access is unavailable in this browser or requires HTTPS.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
            : { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });

        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.addEventListener('ended', () => {
            setCameraError('Camera disconnected. Please reconnect and retry.');
            stopStream();
          });
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setCameraActive(true);

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter((d) => d.kind === 'videoinput');
        setCameras(videoInputs);
        if (!deviceId && videoInputs.length > 0) {
          setSelectedDeviceId(videoInputs[0].deviceId);
        }
      } catch (err) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission denied. Please allow camera access in your browser settings.'
            : 'Unable to access camera. Check device availability or use the alternative attendance process.';
        setCameraError(msg);
      }
    },
    [stopStream]
  );

  useEffect(() => {
    void startCamera();
    return () => {
      stopStream();
    };
  }, [startCamera, stopStream]);

  // Periodic live face detection & quality check
  useEffect(() => {
    if (!cameraActive) return;

    const timer = window.setInterval(() => {
      if (videoRef.current && canvasRef.current && videoRef.current.readyState >= 2) {
        void faceDetectionProvider
          .analyzeFrame(videoRef.current, canvasRef.current)
          .then(setAnalysis);
      }
    }, 550);

    return () => window.clearInterval(timer);
  }, [cameraActive]);

  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current || !cameraActive) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frames: string[] = [];
    for (let i = 0; i < frameCount; i += 1) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(canvas.toDataURL('image/jpeg', 0.85));
      if (i < frameCount - 1) {
        await new Promise((r) => setTimeout(r, 450));
      }
    }

    await onCaptureFrames(frames);
  };

  return (
    <div className="space-y-4">
      {cameras.length > 1 ? (
        <Select
          label="Select Camera"
          value={selectedDeviceId}
          onChange={(e) => {
            setSelectedDeviceId(e.target.value);
            void startCamera(e.target.value);
          }}
          options={cameras.map((cam, idx) => ({
            value: cam.deviceId,
            label: cam.label || `Camera ${idx + 1}`,
          }))}
        />
      ) : null}

      {challengeInstruction ? (
        <div className="rounded-control border border-brand-blue/30 bg-brand-blue-soft p-3 text-sm font-medium text-brand-navy">
          Liveness Prompt: <span className="font-bold">{challengeInstruction}</span>
        </div>
      ) : null}

      {cameraError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-card border border-red-200 bg-red-50 p-8 text-center">
          <CameraOff className="h-10 w-10 text-red-500" />
          <p className="text-sm font-medium text-red-800">{cameraError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void startCamera(selectedDeviceId || undefined)}
          >
            Retry Camera
          </Button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-card border border-surface-border bg-brand-navy-dark">
          <video
            ref={videoRef}
            playsInline
            muted
            className="aspect-[4/3] w-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* Face oval overlay */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className={`h-56 w-44 rounded-full border-2 border-dashed transition-colors sm:h-64 sm:w-52 ${
                analysis.ready ? 'border-emerald-400' : 'border-amber-300'
              }`}
            />
          </div>

          {/* Live guidance pill */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
            <Badge variant={analysis.ready ? 'teal' : 'amber'}>
              <span className="inline-flex items-center gap-1.5">
                {analysis.ready ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                <span>{analysis.guidance}</span>
              </span>
            </Badge>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-500">
          Detection mode:{' '}
          {analysis.detectorMode === 'BROWSER_FACE_DETECTOR'
            ? 'Browser FaceDetector + Quality Check'
            : 'Frame Lighting Check (Backend CV validates face)'}
        </span>

        <Button
          type="button"
          variant="primary"
          leftIcon={<Camera className="h-4 w-4" />}
          isLoading={isSubmitting}
          disabled={!cameraActive || !analysis.ready || isSubmitting}
          onClick={() => void handleCapture()}
        >
          {captureLabel}
        </Button>
      </div>
    </div>
  );
}
