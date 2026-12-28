import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES, type PermissionKey } from '@cesme/shared';
import { ApiException } from '../../common/errors/api-exception';
import type { AuthenticatedRequest } from '../../common/types/request.types';
import { PERMISSIONS_METADATA_KEY } from '../auth.constants';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<
      PermissionKey[] | undefined
    >(PERMISSIONS_METADATA_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    if (user.role === 'ADMIN') {
      return true;
    }

    const missing = requiredPermissions.filter((key) => user.permissions[key] !== true);
    if (missing.length > 0) {
      throw new ApiException(
        ERROR_CODES.INSUFFICIENT_PERMISSION,
        HttpStatus.FORBIDDEN,
        undefined,
        { missingPermissions: missing },
      );
    }

    return true;
  }
}
