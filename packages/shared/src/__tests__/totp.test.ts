import { describe, expect, it } from 'vitest';
import {
  decryptSecretAes256Gcm,
  encryptSecretAes256Gcm,
  generateTotpCode,
  generateTotpSecret,
  verifyTotpCode,
} from '../totp';

const TEST_KEY_HEX =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

describe('TOTP and AES-256-GCM helpers', () => {
  it('generates and verifies 6-digit TOTP within t-1, t, t+1 window and rejects stale codes', () => {
    const secret = generateTotpSecret();
    const now = 1_780_000_000_000;

    const currentCode = generateTotpCode(secret, now);
    const prevCode = generateTotpCode(secret, now - 30_000);
    const nextCode = generateTotpCode(secret, now + 30_000);
    const staleCode = generateTotpCode(secret, now - 90_000);

    expect(currentCode).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, currentCode, { epochMs: now })).toBe(true);
    expect(verifyTotpCode(secret, prevCode, { epochMs: now })).toBe(true);
    expect(verifyTotpCode(secret, nextCode, { epochMs: now })).toBe(true);
    expect(verifyTotpCode(secret, staleCode, { epochMs: now })).toBe(false);
    expect(verifyTotpCode(secret, 'not-a-code', { epochMs: now })).toBe(false);
  });

  it('encrypts and decrypts TOTP secrets with AES-256-GCM and rejects tampering', () => {
    const secret = generateTotpSecret();
    const encrypted = encryptSecretAes256Gcm(secret, TEST_KEY_HEX);
    expect(encrypted.startsWith('v1:')).toBe(true);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecretAes256Gcm(encrypted, TEST_KEY_HEX)).toBe(secret);

    const parts = encrypted.split(':');
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3]?.slice(0, -2)}ff`;
    expect(() => decryptSecretAes256Gcm(tampered, TEST_KEY_HEX)).toThrow();
  });
});
