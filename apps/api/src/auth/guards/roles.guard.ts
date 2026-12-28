import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES, type UserRole } from '@cesme/shared';
import { ApiException } from '../../common/errors/api-exception';
import type { AuthenticatedRequest } from '../../common/types/request.types';
import { ROLES_METADATA_KEY } from '../auth.constants';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      ROLES_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    if (!requiredRoles.includes(user.role)) {
      throw new ApiException(
        ERROR_CODES.INSUFFICIENT_ROLE,
        HttpStatus.FORBIDDEN,
        undefined,
        { requiredRoles, actualRole: user.role },
      );
    }

    return true;
  }
}
