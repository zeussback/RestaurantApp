import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ERROR_CODES, uuidSchema } from '@cesme/shared';
import { TenantContextService } from '../../common/context/tenant-context.service';
import { ApiException } from '../../common/errors/api-exception';
import type { AuthenticatedRequest } from '../../common/types/request.types';

@Injectable()
export class TenantContextGuard implements CanActivate {
  constructor(private readonly tenantContext: TenantContextService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const principal = request.user;

    if (!principal) {
      throw new ApiException(
        ERROR_CODES.TENANT_CONTEXT_MISSING,
        HttpStatus.UNAUTHORIZED,
      );
    }

    const tenantIdValid = uuidSchema.safeParse(principal.tenantId).success;
    const branchIdValid = uuidSchema.safeParse(principal.branchId).success;
    if (!tenantIdValid || !branchIdValid) {
      throw new ApiException(
        ERROR_CODES.TENANT_CONTEXT_MISSING,
        HttpStatus.FORBIDDEN,
      );
    }

    const headerTenantId = request.headers['x-tenant-id'];
    if (
      typeof headerTenantId === 'string' &&
      headerTenantId.trim().length > 0 &&
      headerTenantId.trim() !== principal.tenantId
    ) {
      throw new ApiException(
        ERROR_CODES.TENANT_CONTEXT_MISMATCH,
        HttpStatus.FORBIDDEN,
      );
    }

    const ctx = {
      tenantId: principal.tenantId,
      branchId: principal.branchId,
      userId: principal.userId,
      sessionId: principal.sessionId,
      role: principal.role,
      permissions: principal.permissions,
    };

    request.tenantContext = ctx;
    this.tenantContext.enterWith(ctx);
    return true;
  }
}
