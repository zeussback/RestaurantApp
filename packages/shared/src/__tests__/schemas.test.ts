import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACCENT_HEX,
  getContrastRatio,
  hasAccessibleWhiteTextContrast,
  resolveSafeBrandAccent,
} from '../color';
import { loginSchema, pinSchema, tenantSlugSchema } from '../schemas';

describe('WCAG brand accent contrast & Zod schemas', () => {
  it('enforces >= 4.5:1 white text contrast on tenant brand accent colors', () => {
    expect(getContrastRatio('#0F4C81', '#FFFFFF')).toBeGreaterThan(8.5);
    expect(hasAccessibleWhiteTextContrast('#0F4C81')).toBe(true);
    expect(hasAccessibleWhiteTextContrast('#FACC15')).toBe(false);
    expect(resolveSafeBrandAccent('#FACC15')).toBe(DEFAULT_ACCENT_HEX);
    expect(resolveSafeBrandAccent('#1E3A8A')).toBe('#1E3A8A');
  });

  it('validates PIN 4-6 digits, tenantSlug, and login payload', () => {
    expect(pinSchema.safeParse('1453').success).toBe(true);
    expect(pinSchema.safeParse('123456').success).toBe(true);
    expect(pinSchema.safeParse('123').success).toBe(false);
    expect(pinSchema.safeParse('12ab').success).toBe(false);

    expect(tenantSlugSchema.safeParse('cesme-pilot').success).toBe(true);
    expect(tenantSlugSchema.safeParse('INVALID SLUG!').success).toBe(false);

    expect(
      loginSchema.safeParse({
        tenantSlug: 'cesme-pilot',
        identifier: 'admin@cesmepilot.com',
        password: 'Password123',
      }).success,
    ).toBe(true);
  });
});
