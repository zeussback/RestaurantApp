export const USER_ROLES = ['ADMIN', 'WAITER', 'KITCHEN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const PERMISSION_KEYS = [
  'canDoorCheckout',
  'canCashier',
  'canInventory',
] as const;
export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export interface UserPermissions {
  canDoorCheckout: boolean;
  canCashier: boolean;
  canInventory: boolean;
}

export const DEFAULT_USER_PERMISSIONS: UserPermissions = {
  canDoorCheckout: false,
  canCashier: false,
  canInventory: false,
};

export const BUSINESS_DAY_STATUSES = ['OPEN', 'CLOSED'] as const;
export type BusinessDayStatus = (typeof BUSINESS_DAY_STATUSES)[number];

export const ZONE_TYPES = ['BEACH', 'CABANA', 'RESTAURANT', 'BAR'] as const;
export type ZoneType = (typeof ZONE_TYPES)[number];

export const MIN_SPEND_MODES = ['NONE', 'PER_TABLE', 'PER_PERSON'] as const;
export type MinSpendMode = (typeof MIN_SPEND_MODES)[number];

export const TABLE_STATUSES = ['AVAILABLE', 'OCCUPIED', 'RESERVED'] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];

export const TABLE_SESSION_STATUSES = ['OPEN', 'CLOSED'] as const;
export type TableSessionStatus = (typeof TABLE_SESSION_STATUSES)[number];

export const BILLING_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID'] as const;
export type BillingStatus = (typeof BILLING_STATUSES)[number];

export const AUDIT_SEVERITIES = ['INFO', 'WARN', 'HIGH'] as const;
export type AuditSeverity = (typeof AUDIT_SEVERITIES)[number];

export interface AuthenticatedUserDto {
  id: string;
  tenantId: string;
  branchId: string;
  fullName: string;
  email: string | null;
  phoneE164: string;
  role: UserRole;
  permissions: UserPermissions;
}

export interface TenantSummaryDto {
  id: string;
  slug: string;
  shortCode: string;
  name: string;
  brandAccentHex: string;
  logoUrl: string | null;
}

export interface BranchSummaryDto {
  id: string;
  slug: string;
  name: string;
  businessDayStartHour: number;
  timezone: string;
}

export interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: AuthenticatedUserDto;
  tenant: TenantSummaryDto;
  branch: BranchSummaryDto;
}

export interface AuthMeResponseDto {
  user: AuthenticatedUserDto;
  tenant: TenantSummaryDto;
  branch: BranchSummaryDto;
  staffCandidates: Array<{
    id: string;
    fullName: string;
    role: UserRole;
  }>;
}

export interface ManagerPinVerificationDto {
  verified: true;
  manager: {
    id: string;
    fullName: string;
    role: UserRole;
  };
  verifiedAt: string;
}

export interface SystemTimeResponseDto {
  server_epoch_ms: number;
}

export interface HealthCheckResponseDto {
  status: 'ok' | 'degraded';
  checks: {
    postgres: 'up' | 'down';
    redis: 'up' | 'down';
  };
  timestamp: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
