import type { Request } from 'express';
import type { UserPermissions, UserRole } from '@cesme/shared';
import type { TenantRequestContext } from '../context/tenant-context.service';

export interface AuthenticatedPrincipal {
  userId: string;
  tenantId: string;
  branchId: string;
  sessionId: string;
  jti: string;
  role: UserRole;
  permissions: UserPermissions;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedPrincipal;
  tenantContext?: TenantRequestContext;
}
