import crypto from 'crypto';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';

export interface EncryptedBiometricPayload {
  encryptedTemplate: string;
  encryptionIv: string;
  encryptionAuthTag: string;
  encryptionKeyVersion: string;
}

function getEncryptionKey(): Buffer {
  const raw = env.FACE_TEMPLATE_ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new AppError(
      'Biometric template encryption key is not configured on the server.',
      503,
      'BIOMETRIC_KEY_NOT_CONFIGURED'
    );
  }

  // Accept 64-char hex or base64 encoding of 32 bytes
  const keyBuf = /^[0-9a-fA-F]{64}$/.test(raw)
    ? Buffer.from(raw, 'hex')
    : Buffer.from(raw, 'base64');

  if (keyBuf.length !== 32) {
    throw new AppError(
      'Biometric template encryption key must be 32 bytes (AES-256-GCM).',
      503,
      'BIOMETRIC_KEY_INVALID'
    );
  }

  return keyBuf;
}

export function encryptBiometricTemplate(embedding: number[]): EncryptedBiometricPayload {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const plaintext = Buffer.from(JSON.stringify(embedding), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedTemplate: encrypted.toString('base64'),
    encryptionIv: iv.toString('base64'),
    encryptionAuthTag: authTag.toString('base64'),
    encryptionKeyVersion: env.FACE_ENCRYPTION_KEY_VERSION,
  };
}

export function decryptBiometricTemplate(payload: EncryptedBiometricPayload): number[] {
  const key = getEncryptionKey();
  const iv = Buffer.from(payload.encryptionIv, 'base64');
  const authTag = Buffer.from(payload.encryptionAuthTag, 'base64');
  const ciphertext = Buffer.from(payload.encryptedTemplate, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const parsed = JSON.parse(decrypted.toString('utf8')) as unknown;

  if (!Array.isArray(parsed) || parsed.some((v) => typeof v !== 'number')) {
    throw new AppError('Corrupted biometric template payload', 500, 'TEMPLATE_CORRUPT');
  }

  return parsed;
}
