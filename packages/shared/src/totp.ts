import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export const TOTP_DEFAULT_PERIOD_SECONDS = 30;
export const TOTP_DEFAULT_DIGITS = 6;
export const TOTP_DEFAULT_WINDOW = 1; // Accepts t-1, t, t+1

export function encodeBase32(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function decodeBase32(input: string): Buffer {
  const normalized = input.toUpperCase().replace(/=+$/g, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const ch of normalized) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) {
      throw new Error(`Geçersiz Base32 karakteri: "${ch}"`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/**
 * Generates a cryptographically strong Base32 TOTP secret (20 bytes / 160-bit).
 */
export function generateTotpSecret(byteLength = 20): string {
  return encodeBase32(randomBytes(byteLength));
}

/**
 * Computes RFC 6238 TOTP code for a given Base32 secret and epoch millisecond timestamp.
 */
export function generateTotpCode(
  base32Secret: string,
  epochMs: number = Date.now(),
  periodSeconds: number = TOTP_DEFAULT_PERIOD_SECONDS,
  digits: number = TOTP_DEFAULT_DIGITS,
): string {
  const key = decodeBase32(base32Secret);
  const counter = BigInt(Math.floor(epochMs / 1000 / periodSeconds));
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(counter, 0);

  const hmac = createHmac('sha1', key).update(counterBuf).digest();
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  const binary =
    (((hmac[offset] ?? 0) & 0x7f) << 24) |
    (((hmac[offset + 1] ?? 0) & 0xff) << 16) |
    (((hmac[offset + 2] ?? 0) & 0xff) << 8) |
    ((hmac[offset + 3] ?? 0) & 0xff);

  const mod = 10 ** digits;
  return (binary % mod).toString().padStart(digits, '0');
}

/**
 * Verifies a 6-digit TOTP code across `[t - window, t + window]` using constant-time comparison.
 */
export function verifyTotpCode(
  base32Secret: string,
  token: string,
  options?: {
    epochMs?: number;
    periodSeconds?: number;
    digits?: number;
    window?: number;
  },
): boolean {
  const digits = options?.digits ?? TOTP_DEFAULT_DIGITS;
  const periodSeconds = options?.periodSeconds ?? TOTP_DEFAULT_PERIOD_SECONDS;
  const window = options?.window ?? TOTP_DEFAULT_WINDOW;
  const epochMs = options?.epochMs ?? Date.now();

  const cleaned = token.trim();
  if (!new RegExp(`^\\d{${digits}}$`).test(cleaned)) {
    return false;
  }

  const candidateBuf = Buffer.from(cleaned, 'utf8');
  for (let delta = -window; delta <= window; delta += 1) {
    const shiftedEpoch = epochMs + delta * periodSeconds * 1000;
    const expected = generateTotpCode(base32Secret, shiftedEpoch, periodSeconds, digits);
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (
      expectedBuf.length === candidateBuf.length &&
      timingSafeEqual(expectedBuf, candidateBuf)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Encrypts a plaintext TOTP secret with AES-256-GCM (format: `v1:<ivHex>:<authTagHex>:<cipherHex>`).
 */
export function encryptSecretAes256Gcm(plaintext: string, keyHex: string): string {
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('AES-256-GCM anahtarı tam olarak 32 byte (64 hex karakter) olmalıdır');
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts a secret produced by `encryptSecretAes256Gcm`.
 */
export function decryptSecretAes256Gcm(payload: string, keyHex: string): string {
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('AES-256-GCM anahtarı tam olarak 32 byte (64 hex karakter) olmalıdır');
  }
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Şifreli veri formatı geçersiz');
  }
  const [, ivHex = '', authTagHex = '', cipherHex = ''] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const ciphertext = Buffer.from(cipherHex, 'hex');

  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}
