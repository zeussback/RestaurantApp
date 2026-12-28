import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ERROR_CODES } from '@cesme/shared';
import { ApiException } from '../../common/errors/api-exception';
import type { AuthenticatedRequest } from '../../common/types/request.types';
import { getAppEnv } from '../../config/env';
import { RedisService } from '../../redis/redis.service';
import {
  type AccessJwtPayload,
  type RedisAuthSession,
  authSessionRedisKey,
  normalizePermissions,
} from '../auth.constants';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly redis: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);
    if (!token) {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    const env = getAppEnv();
    let payload: AccessJwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessJwtPayload>(token, {
        secret: env.JWT_ACCESS_SECRET,
      });
    } catch {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    if (
      payload.type !== 'access' ||
      !payload.sub ||
      !payload.tenantId ||
      !payload.branchId ||
      !payload.sessionId
    ) {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    const rawSession = await this.redis.client.get(
      authSessionRedisKey(payload.tenantId, payload.sessionId),
    );
    if (!rawSession) {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    let session: RedisAuthSession;
    try {
      session = JSON.parse(rawSession) as RedisAuthSession;
    } catch {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    if (session.userId !== payload.sub || session.accessJti !== payload.jti) {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    request.user = {
      userId: payload.sub,
      tenantId: payload.tenantId,
      branchId: payload.branchId,
      sessionId: payload.sessionId,
      jti: payload.jti,
      role: payload.role,
      permissions: normalizePermissions(payload.permissions),
    };

    return true;
  }

  private extractBearerToken(request: AuthenticatedRequest): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string') {
      return null;
    }
    const [scheme, token] = authHeader.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return null;
    }
    return token.trim();
  }
}
