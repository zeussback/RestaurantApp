import { z } from 'zod';
import {
  AUDIT_SEVERITIES,
  MIN_SPEND_MODES,
  TABLE_STATUSES,
  USER_ROLES,
  ZONE_TYPES,
} from './types';

export const uuidSchema = z.string().uuid('Geçerli bir UUID giriniz');

export const tenantSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'İşletme kodu en az 2 karakter olmalıdır')
  .max(64, 'İşletme kodu en fazla 64 karakter olabilir')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'İşletme kodu yalnızca küçük harf, rakam ve tire içerebilir');

export const phoneE164Schema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{7,14}$/, 'Telefon numarası +90... E.164 formatında olmalıdır');

export const pinSchema = z
  .string()
  .trim()
  .regex(/^\d{4,6}$/, 'PIN kodu 4 ile 6 hane arasında rakamlardan oluşmalıdır');

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Renk kodu #RRGGBB formatında olmalıdır');

export const userPermissionsSchema = z.object({
  canDoorCheckout: z.boolean().default(false),
  canCashier: z.boolean().default(false),
  canInventory: z.boolean().default(false),
});

export const loginSchema = z.object({
  tenantSlug: tenantSlugSchema,
  identifier: z
    .string()
    .trim()
    .min(3, 'E-posta veya telefon numarası giriniz')
    .max(160, 'Giriş bilgisi çok uzun'),
  password: z
    .string()
    .min(6, 'Şifre en az 6 karakter olmalıdır')
    .max(128, 'Şifre çok uzun'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, 'Geçerli bir yenileme anahtarı gereklidir'),
});
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export const logoutSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});
export type LogoutInput = z.infer<typeof logoutSchema>;

export const pinSwitchSchema = z.object({
  pin: pinSchema,
  userId: uuidSchema.optional(),
});
export type PinSwitchInput = z.infer<typeof pinSwitchSchema>;

export const verifyManagerPinSchema = z.object({
  pin: pinSchema,
  managerUserId: uuidSchema.optional(),
  reason: z.string().trim().min(3, 'Gerekçe en az 3 karakter olmalıdır').max(250).optional(),
  action: z.string().trim().min(2).max(80).optional(),
});
export type VerifyManagerPinInput = z.infer<typeof verifyManagerPinSchema>;

export const userRoleSchema = z.enum(USER_ROLES);
export const zoneTypeSchema = z.enum(ZONE_TYPES);
export const tableStatusSchema = z.enum(TABLE_STATUSES);
export const minSpendModeSchema = z.enum(MIN_SPEND_MODES);
export const auditSeveritySchema = z.enum(AUDIT_SEVERITIES);
