export type FaceGuidanceMessage =
  | 'No face detected.'
  | 'Face detected.'
  | 'Multiple faces detected.'
  | 'Move closer.'
  | 'Move farther away.'
  | 'Improve lighting.'
  | 'Center your face.'
  | 'Face capture ready.';

export interface FaceDetectionAnalysis {
  faceCount: number;
  ready: boolean;
  guidance: FaceGuidanceMessage;
  lightingOk: boolean;
  detectorMode: 'BROWSER_FACE_DETECTOR' | 'QUALITY_FALLBACK';
}

export interface FaceDetectionProvider {
  readonly name: string;
  analyzeFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement): Promise<FaceDetectionAnalysis>;
}

interface DetectedFaceBox {
  boundingBox: DOMRectReadOnly;
}

interface BrowserFaceDetectorInstance {
  detect(image: ImageBitmapSource): Promise<DetectedFaceBox[]>;
}

declare global {
  interface Window {
    FaceDetector?: new (options?: {
      fastMode?: boolean;
      maxDetectedFaces?: number;
    }) => BrowserFaceDetectorInstance;
  }
}

function measureFrameLuminance(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): number {
  const sampleW = Math.min(160, width);
  const sampleH = Math.min(120, height);
  const data = ctx.getImageData(
    Math.floor((width - sampleW) / 2),
    Math.floor((height - sampleH) / 2),
    sampleW,
    sampleH
  ).data;

  let total = 0;
  const pixelCount = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  return pixelCount > 0 ? total / pixelCount : 0;
}

export class BrowserFaceDetectionProvider implements FaceDetectionProvider {
  readonly name = 'browser-shape-detection-and-quality';
  private detector: BrowserFaceDetectorInstance | null = null;

  constructor() {
    if (typeof window !== 'undefined' && typeof window.FaceDetector === 'function') {
      try {
        this.detector = new window.FaceDetector({
          fastMode: true,
          maxDetectedFaces: 3,
        });
      } catch {
        this.detector = null;
      }
    }
  }

  async analyzeFrame(
    video: HTMLVideoElement,
    canvas: HTMLCanvasElement
  ): Promise<FaceDetectionAnalysis> {
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return {
        faceCount: 0,
        ready: false,
        guidance: 'No face detected.',
        lightingOk: false,
        detectorMode: 'QUALITY_FALLBACK',
      };
    }

    ctx.drawImage(video, 0, 0, width, height);
    const avgLuminance = measureFrameLuminance(ctx, width, height);
    const lightingOk = avgLuminance >= 48 && avgLuminance <= 235;

    if (!lightingOk) {
      return {
        faceCount: 0,
        ready: false,
        guidance: 'Improve lighting.',
        lightingOk: false,
        detectorMode: this.detector ? 'BROWSER_FACE_DETECTOR' : 'QUALITY_FALLBACK',
      };
    }

    if (this.detector) {
      try {
        const faces = await this.detector.detect(video);
        if (faces.length === 0) {
          return {
            faceCount: 0,
            ready: false,
            guidance: 'No face detected.',
            lightingOk: true,
            detectorMode: 'BROWSER_FACE_DETECTOR',
          };
        }
        if (faces.length > 1) {
          return {
            faceCount: faces.length,
            ready: false,
            guidance: 'Multiple faces detected.',
            lightingOk: true,
            detectorMode: 'BROWSER_FACE_DETECTOR',
          };
        }

        const box = faces[0].boundingBox;
        const widthRatio = box.width / width;
        const centerX = (box.x + box.width / 2) / width;
        const centerY = (box.y + box.height / 2) / height;

        if (widthRatio < 0.2) {
          return {
            faceCount: 1,
            ready: false,
            guidance: 'Move closer.',
            lightingOk: true,
            detectorMode: 'BROWSER_FACE_DETECTOR',
          };
        }
        if (widthRatio > 0.65) {
          return {
            faceCount: 1,
            ready: false,
            guidance: 'Move farther away.',
            lightingOk: true,
            detectorMode: 'BROWSER_FACE_DETECTOR',
          };
        }
        if (Math.abs(centerX - 0.5) > 0.18 || Math.abs(centerY - 0.5) > 0.2) {
          return {
            faceCount: 1,
            ready: false,
            guidance: 'Center your face.',
            lightingOk: true,
            detectorMode: 'BROWSER_FACE_DETECTOR',
          };
        }

        return {
          faceCount: 1,
          ready: true,
          guidance: 'Face capture ready.',
          lightingOk: true,
          detectorMode: 'BROWSER_FACE_DETECTOR',
        };
      } catch {
        // Fall through to quality fallback if FaceDetector throws on frame
      }
    }

    // Fallback when browser FaceDetector API is unavailable:
    // Validates lighting & camera frame readiness; backend internal CV performs strict face detection.
    return {
      faceCount: 1,
      ready: true,
      guidance: 'Face capture ready.',
      lightingOk: true,
      detectorMode: 'QUALITY_FALLBACK',
    };
  }
}

export const faceDetectionProvider = new BrowserFaceDetectionProvider();
