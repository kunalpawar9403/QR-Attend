# QR Attend — Biometric Face Verification Architecture & Operations

## 1. Architecture Overview
- **Attendance Mode**: `QR Code Scanning + 1:1 Face Verification` (when `organization.settings.qrFaceRequired === true`; QR-only mode remains preserved when `false`).
- **Frontend Face Detection**: `BrowserFaceDetectionProvider` (`frontend/src/services/face/FaceDetectionProvider.ts`) provides real-time camera availability/permission/disconnection handling, frame luminance checks, and browser `FaceDetector` alignment/size/multi-face guidance.
- **Backend Providers**:
  - `HttpInternalFaceServiceProvider` (`backend/src/modules/face/providers/face.providers.ts`) delegates embedding extraction and 1:1 verification to a private internal microservice (`FACE_SERVICE_URL`). It **fails closed (`503`)** if unconfigured.
  - `ConfigurablePadProvider` supports `INTERNAL_SERVICE` (delegating to `/v1/pad`) and `LIMITED_PROTOTYPE` (server-bound challenge nonce, multi-frame distinctness, and minimum latency; explicitly labeled `LIMITED_PROTOTYPE` and **not** production-grade anti-spoofing).

## 2. Encryption & Key Rotation
- Biometric embeddings are encrypted at rest with **AES-256-GCM** (`backend/src/modules/face/face.crypto.ts`) using `FACE_TEMPLATE_ENCRYPTION_KEY` (32 bytes, managed outside PostgreSQL via KMS/Vault).
- To rotate keys: increment `FACE_ENCRYPTION_KEY_VERSION` (e.g., `v2`), deploy the new key, and re-enroll or re-encrypt existing `face_enrollments` records in an offline maintenance job.

## 3. Privacy, Consent & Alternatives
- Explicit consent is recorded in `face_consents` before capture; School and Coaching organizations support parent/guardian consent fields for minors.
- Withdrawing consent (`POST /api/v1/face/consent/withdraw`) immediately sets `withdrawnAt`, `deletedAt`, revokes `face_enrollments`, and clears `encryptedTemplate`, `encryptionIv`, and `encryptionAuthTag`.
- Administrators must provide an authorized non-biometric alternative (e.g., QR-only mode or manual attendance/corrections).

## 4. Manual Database Migration
```bash
cd backend
npx prisma generate
npx prisma migrate deploy
```
