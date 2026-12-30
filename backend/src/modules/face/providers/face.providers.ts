import crypto from 'crypto';
import { env } from '../../../config/env';
import { AppError } from '../../../utils/AppError';

export interface FaceDetectionResult {
  faceCount: number;
  qualityOk: boolean;
  reasonCode?: 'NO_FACE' | 'MULTIPLE_FACES' | 'LOW_QUALITY';
  message?: string;
}

export interface FaceEmbeddingResult {
  embedding: number[];
  modelVersion: string;
}

export interface FaceCompareResult {
  matched: boolean;
  modelVersion: string;
}

export interface LivenessVerificationResult {
  passed: boolean;
  protectionLevel: 'INTERNAL_PAD_V1' | 'LIMITED_PROTOTYPE';
  resultCode: string;
  reason?: string;
}

export interface FaceDetectionProvider {
  readonly name: string;
  detect(imageBase64: string): Promise<FaceDetectionResult>;
}

export interface FaceRecognitionProvider {
  readonly name: string;
  readonly modelVersion: string;
  isConfigured(): boolean;
  healthCheck(): Promise<{ available: boolean; detail: string }>;
  extractEmbedding(samplesBase64: string[]): Promise<FaceEmbeddingResult>;
  verifyOneToOne(
    probeImageBase64: string,
    enrolledEmbedding: number[],
    threshold: number
  ): Promise<FaceCompareResult>;
}

export interface LivenessDetectionProvider {
  readonly name: string;
  readonly protectionLevel: 'INTERNAL_PAD_V1' | 'LIMITED_PROTOTYPE';
  verifyChallenge(params: {
    framesBase64: string[];
    expectedChallenge: { action: string; nonce: string };
    submittedChallengeNonce: string;
    challengeCreatedAt: Date;
  }): Promise<LivenessVerificationResult>;
}

/**
 * Connects over a private/internal network to the Python ONNX/InsightFace
 * inference microservice. Never exposed to the public internet.
 * Fails closed (503) if FACE_SERVICE_URL is not configured.
 */
export class HttpInternalFaceServiceProvider
  implements FaceDetectionProvider, FaceRecognitionProvider
{
  readonly name = 'internal-http-face-service';
  readonly modelVersion = env.FACE_MODEL_VERSION;

  isConfigured(): boolean {
    return Boolean(env.FACE_SERVICE_URL && env.FACE_SERVICE_API_KEY);
  }

  private async postInternal<T>(path: string, body: unknown): Promise<T> {
    if (!env.FACE_SERVICE_URL || !env.FACE_SERVICE_API_KEY) {
      throw new AppError(
        'Face verification service is not configured. Please use the authorized alternative attendance method.',
        503,
        'FACE_SERVICE_UNAVAILABLE'
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(`${env.FACE_SERVICE_URL.replace(/\/+$/, '')}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Service-Key': env.FACE_SERVICE_API_KEY,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as {
          code?: string;
          message?: string;
        };
        throw new AppError(
          errBody.message || 'Face verification service rejected the capture',
          response.status >= 500 ? 503 : response.status,
          errBody.code || 'FACE_SERVICE_ERROR'
        );
      }

      return (await response.json()) as T;
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        'Face verification service is currently unreachable. Please use the authorized alternative attendance method.',
        503,
        'FACE_SERVICE_UNAVAILABLE'
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  async healthCheck(): Promise<{ available: boolean; detail: string }> {
    if (!this.isConfigured()) {
      return {
        available: false,
        detail: 'FACE_SERVICE_URL or FACE_SERVICE_API_KEY is not configured.',
      };
    }

    try {
      const res = await fetch(`${env.FACE_SERVICE_URL!.replace(/\/+$/, '')}/health`, {
        headers: { 'X-Internal-Service-Key': env.FACE_SERVICE_API_KEY! },
      });
      return {
        available: res.ok,
        detail: res.ok ? `Connected (${this.modelVersion})` : `HTTP ${res.status}`,
      };
    } catch {
      return { available: false, detail: 'Internal inference service unreachable.' };
    }
  }

  async detect(imageBase64: string): Promise<FaceDetectionResult> {
    return this.postInternal<FaceDetectionResult>('/v1/detect', {
      imageBase64,
    });
  }

  async extractEmbedding(samplesBase64: string[]): Promise<FaceEmbeddingResult> {
    return this.postInternal<FaceEmbeddingResult>('/v1/embed', {
      samplesBase64,
      modelVersion: this.modelVersion,
    });
  }

  async verifyOneToOne(
    probeImageBase64: string,
    enrolledEmbedding: number[],
    threshold: number
  ): Promise<FaceCompareResult> {
    return this.postInternal<FaceCompareResult>('/v1/verify', {
      probeImageBase64,
      enrolledEmbedding,
      threshold,
      modelVersion: this.modelVersion,
    });
  }
}

/**
 * Presentation Attack Detection provider.
 * When FACE_PAD_MODE=INTERNAL_SERVICE, delegates to `/v1/pad` on the internal
 * inference service. When FACE_PAD_MODE=LIMITED_PROTOTYPE, performs server-bound
 * challenge timing + multi-frame distinctness validation and explicitly labels
 * all attempts as LIMITED_PROTOTYPE (not production-grade anti-spoofing).
 */
export class ConfigurablePadProvider implements LivenessDetectionProvider {
  readonly name = 'configurable-pad-provider';
  readonly protectionLevel =
    env.FACE_PAD_MODE === 'INTERNAL_SERVICE' ? 'INTERNAL_PAD_V1' : 'LIMITED_PROTOTYPE';

  async verifyChallenge(params: {
    framesBase64: string[];
    expectedChallenge: { action: string; nonce: string };
    submittedChallengeNonce: string;
    challengeCreatedAt: Date;
  }): Promise<LivenessVerificationResult> {
    if (params.submittedChallengeNonce !== params.expectedChallenge.nonce) {
      return {
        passed: false,
        protectionLevel: this.protectionLevel,
        resultCode: 'CHALLENGE_NONCE_MISMATCH',
        reason: 'Liveness challenge nonce does not match active session.',
      };
    }

    if (params.framesBase64.length < 2) {
      return {
        passed: false,
        protectionLevel: this.protectionLevel,
        resultCode: 'INSUFFICIENT_FRAMES',
        reason: 'At least 2 sequential frames are required for liveness verification.',
      };
    }

    // Reject identical replayed frames
    const frameHashes = new Set(
      params.framesBase64.map((frame) =>
        crypto.createHash('sha256').update(frame).digest('hex')
      )
    );
    if (frameHashes.size < 2) {
      return {
        passed: false,
        protectionLevel: this.protectionLevel,
        resultCode: 'STATIC_REPLAY_DETECTED',
        reason: 'Identical static frames detected. Please capture live movement.',
      };
    }

    if (env.FACE_PAD_MODE === 'INTERNAL_SERVICE') {
      if (!env.FACE_SERVICE_URL || !env.FACE_SERVICE_API_KEY) {
        return {
          passed: false,
          protectionLevel: 'INTERNAL_PAD_V1',
          resultCode: 'PAD_SERVICE_UNAVAILABLE',
          reason: 'Internal PAD inference service is not configured.',
        };
      }

      try {
        const res = await fetch(`${env.FACE_SERVICE_URL.replace(/\/+$/, '')}/v1/pad`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Internal-Service-Key': env.FACE_SERVICE_API_KEY,
          },
          body: JSON.stringify({
            framesBase64: params.framesBase64,
            action: params.expectedChallenge.action,
          }),
        });
        if (!res.ok) {
          return {
            passed: false,
            protectionLevel: 'INTERNAL_PAD_V1',
            resultCode: 'PAD_MODEL_REJECTED',
            reason: 'Presentation attack check did not pass.',
          };
        }
        const data = (await res.json()) as { passed: boolean; resultCode?: string };
        return {
          passed: Boolean(data.passed),
          protectionLevel: 'INTERNAL_PAD_V1',
          resultCode: data.resultCode || (data.passed ? 'PAD_PASSED' : 'PAD_FAILED'),
        };
      } catch {
        return {
          passed: false,
          protectionLevel: 'INTERNAL_PAD_V1',
          resultCode: 'PAD_SERVICE_UNREACHABLE',
          reason: 'Unable to reach PAD inference service.',
        };
      }
    }

    // Limited prototype protection: enforces session-bound nonce, multi-frame
    // distinctness, and minimum human response latency (>400ms).
    const elapsedMs = Date.now() - params.challengeCreatedAt.getTime();
    if (elapsedMs < 400) {
      return {
        passed: false,
        protectionLevel: 'LIMITED_PROTOTYPE',
        resultCode: 'CHALLENGE_TOO_FAST',
        reason: 'Challenge completed too quickly; please try again.',
      };
    }

    return {
      passed: true,
      protectionLevel: 'LIMITED_PROTOTYPE',
      resultCode: 'LIMITED_PROTOTYPE_PASSED',
    };
  }
}

export const faceRecognitionProvider = new HttpInternalFaceServiceProvider();
export const livenessDetectionProvider = new ConfigurablePadProvider();
