import { DEFAULT_USER_PERMISSIONS, type UserPermissions, type UserRole } from '@cesme/shared';

export const PIN_MAX_FAILED_ATTEMPTS = 5;
export const PIN_LOCK_DURATION_MS = 5 * 60 * 1000; // 5 minutes
export const ROLES_METADATA_KEY = 'auth:roles';
export const PERMISSIONS_METADATA_KEY = 'auth:permissions';

export interface AccessJwtPayload {
  type: 'access';
  sub: string;
  tenantId: string;
  branchId: string;
  sessionId: string;
  jti: string;
  role: UserRole;
  permissions: UserPermissions;
}

export interface RefreshJwtPayload {
  type: 'refresh';
  sub: string;
  tenantId: string;
  branchId: string;
  sessionId: string;
  jti: string;
}

export interface RedisAuthSession {
  userId: string;
  tenantId: string;
  branchId: string;
  refreshJti: string;
  accessJti: string;
  createdAt: string;
  updatedAt: string;
}

export function authSessionRedisKey(tenantId: string, sessionId: string): string {
  return `auth:session:${tenantId}:${sessionId}`;
}

export function pinSwitchFailRedisKey(
  tenantId: string,
  branchId: string,
  sessionId: string,
): string {
  return `auth:pin_switch_fail:${tenantId}:${branchId}:${sessionId}`;
}

export function pinSwitchLockRedisKey(
  tenantId: string,
  branchId: string,
  sessionId: string,
): string {
  return `auth:pin_switch_lock:${tenantId}:${branchId}:${sessionId}`;
}

export function normalizePermissions(raw: unknown): UserPermissions {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_USER_PERMISSIONS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    canDoorCheckout: obj.canDoorCheckout === true,
    canCashier: obj.canCashier === true,
    canInventory: obj.canInventory === true,
  };
}
