import { randomUUID } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  type AuthMeResponseDto,
  type AuthResponseDto,
  type AuthenticatedUserDto,
  type BranchSummaryDto,
  ERROR_CODES,
  type LoginInput,
  type PinSwitchInput,
  type RefreshTokenInput,
  type TenantSummaryDto,
} from '@cesme/shared';
import * as argon2 from 'argon2';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/errors/api-exception';
import type { AuthenticatedPrincipal } from '../common/types/request.types';
import { getAppEnv } from '../config/env';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';
import {
  type AccessJwtPayload,
  PIN_LOCK_DURATION_MS,
  PIN_MAX_FAILED_ATTEMPTS,
  type RedisAuthSession,
  type RefreshJwtPayload,
  authSessionRedisKey,
  normalizePermissions,
  pinSwitchFailRedisKey,
  pinSwitchLockRedisKey,
} from './auth.constants';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
  ) {}

  async login(input: LoginInput): Promise<AuthResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: input.tenantSlug },
    });

    if (!tenant) {
      throw new ApiException(ERROR_CODES.TENANT_NOT_FOUND, HttpStatus.NOT_FOUND);
    }
    if (!tenant.isActive) {
      throw new ApiException(ERROR_CODES.TENANT_INACTIVE, HttpStatus.FORBIDDEN);
    }

    const identifier = input.identifier.trim();
    const isEmail = identifier.includes('@');

    const result = await this.prisma.withTenantTransaction(tenant.id, async (tx) => {
      const user = await tx.user.findFirst({
        where: {
          tenantId: tenant.id,
          deletedAt: null,
          ...(isEmail
            ? { email: { equals: identifier, mode: 'insensitive' } }
            : { phoneE164: identifier }),
        },
        include: {
          branch: true,
        },
      });

      if (!user) {
        return { kind: 'INVALID_CREDENTIALS' as const };
      }

      if (!user.isActive || !user.branch.isActive) {
        await this.audit.recordInTx(tx, {
          tenantId: tenant.id,
          branchId: user.branchId,
          actorUserId: user.id,
          severity: 'WARN',
          eventType: 'AUTH_LOGIN_INACTIVE',
          entityType: 'User',
          entityId: user.id,
        });
        return { kind: 'USER_INACTIVE' as const };
      }

      const validPassword = await argon2.verify(user.passwordHash, input.password);
      if (!validPassword) {
        await this.audit.recordInTx(tx, {
          tenantId: tenant.id,
          branchId: user.branchId,
          actorUserId: user.id,
          severity: 'WARN',
          eventType: 'AUTH_LOGIN_FAILED',
          entityType: 'User',
          entityId: user.id,
          payload: { identifierType: isEmail ? 'email' : 'phone' },
        });
        return { kind: 'INVALID_CREDENTIALS' as const };
      }

      await this.audit.recordInTx(tx, {
        tenantId: tenant.id,
        branchId: user.branchId,
        actorUserId: user.id,
        severity: 'INFO',
        eventType: 'AUTH_LOGIN_SUCCESS',
        entityType: 'User',
        entityId: user.id,
        payload: { role: user.role },
      });

      return { kind: 'OK' as const, user };
    });

    if (result.kind === 'USER_INACTIVE') {
      throw new ApiException(ERROR_CODES.USER_INACTIVE, HttpStatus.FORBIDDEN);
    }
    if (result.kind !== 'OK') {
      throw new ApiException(
        ERROR_CODES.INVALID_CREDENTIALS,
        HttpStatus.UNAUTHORIZED,
      );
    }

    const sessionId = randomUUID();
    return this.issueTokenPair({
      sessionId,
      tenant,
      branch: result.user.branch,
      user: result.user,
    });
  }

  async refresh(input: RefreshTokenInput): Promise<AuthResponseDto> {
    const env = getAppEnv();
    let payload: RefreshJwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshJwtPayload>(
        input.refreshToken,
        { secret: env.JWT_REFRESH_SECRET },
      );
    } catch {
      throw new ApiException(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (
      payload.type !== 'refresh' ||
      !payload.sub ||
      !payload.tenantId ||
      !payload.sessionId
    ) {
      throw new ApiException(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
      );
    }

    const sessionKey = authSessionRedisKey(payload.tenantId, payload.sessionId);
    const rawSession = await this.redis.client.get(sessionKey);
    if (!rawSession) {
      throw new ApiException(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
      );
    }

    const session = JSON.parse(rawSession) as RedisAuthSession;
    if (session.refreshJti !== payload.jti || session.userId !== payload.sub) {
      // Potential refresh token replay — revoke session immediately
      await this.redis.client.del(sessionKey);
      throw new ApiException(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
      );
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: payload.tenantId },
    });
    if (!tenant || !tenant.isActive) {
      await this.redis.client.del(sessionKey);
      throw new ApiException(ERROR_CODES.TENANT_INACTIVE, HttpStatus.FORBIDDEN);
    }

    const user = await this.prisma.withTenantTransaction(tenant.id, (tx) =>
      tx.user.findFirst({
        where: {
          id: payload.sub,
          tenantId: tenant.id,
          isActive: true,
          deletedAt: null,
        },
        include: { branch: true },
      }),
    );

    if (!user || !user.branch.isActive) {
      await this.redis.client.del(sessionKey);
      throw new ApiException(ERROR_CODES.USER_INACTIVE, HttpStatus.FORBIDDEN);
    }

    return this.issueTokenPair({
      sessionId: payload.sessionId,
      tenant,
      branch: user.branch,
      user,
    });
  }

  async logout(principal: AuthenticatedPrincipal): Promise<{ loggedOut: true }> {
    const sessionKey = authSessionRedisKey(principal.tenantId, principal.sessionId);
    await this.redis.client.del(sessionKey);

    await this.audit.record({
      tenantId: principal.tenantId,
      branchId: principal.branchId,
      actorUserId: principal.userId,
      severity: 'INFO',
      eventType: 'AUTH_LOGOUT',
      entityType: 'User',
      entityId: principal.userId,
    });

    return { loggedOut: true };
  }

  async me(principal: AuthenticatedPrincipal): Promise<AuthMeResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: principal.tenantId },
    });
    if (!tenant || !tenant.isActive) {
      throw new ApiException(ERROR_CODES.TENANT_INACTIVE, HttpStatus.FORBIDDEN);
    }

    const data = await this.prisma.withTenantTransaction(tenant.id, async (tx) => {
      const user = await tx.user.findFirst({
        where: {
          id: principal.userId,
          tenantId: tenant.id,
          isActive: true,
          deletedAt: null,
        },
        include: { branch: true },
      });

      if (!user) {
        return null;
      }

      const staffCandidates = await tx.user.findMany({
        where: {
          tenantId: tenant.id,
          branchId: user.branchId,
          isActive: true,
          deletedAt: null,
          pinHash: { not: null },
        },
        select: {
          id: true,
          fullName: true,
          role: true,
        },
        orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
      });

      return { user, staffCandidates };
    });

    if (!data) {
      throw new ApiException(ERROR_CODES.UNAUTHORIZED, HttpStatus.UNAUTHORIZED);
    }

    return {
      user: this.toUserDto(data.user),
      tenant: this.toTenantDto(tenant),
      branch: this.toBranchDto(data.user.branch),
      staffCandidates: data.staffCandidates,
    };
  }

  /**
   * 1-second shared-device staff switch via 4-6 digit PIN.
   * Supports both targeted (`userId` + `pin`) and PIN-only (`pin`) switching,
   * with strict 5-attempt / 5-minute lockout persistence and audit logging.
   */
  async pinSwitch(
    principal: AuthenticatedPrincipal,
    input: PinSwitchInput,
  ): Promise<AuthResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: principal.tenantId },
    });
    if (!tenant || !tenant.isActive) {
      throw new ApiException(ERROR_CODES.TENANT_INACTIVE, HttpStatus.FORBIDDEN);
    }

    const lockKey = pinSwitchLockRedisKey(
      principal.tenantId,
      principal.branchId,
      principal.sessionId,
    );
    const failKey = pinSwitchFailRedisKey(
      principal.tenantId,
      principal.branchId,
      principal.sessionId,
    );

    if (!input.userId) {
      const deviceLockUntilRaw = await this.redis.client.get(lockKey);
      if (deviceLockUntilRaw) {
        const lockedUntilMs = Number(deviceLockUntilRaw);
        if (lockedUntilMs > Date.now()) {
          await this.audit.record({
            tenantId: principal.tenantId,
            branchId: principal.branchId,
            actorUserId: principal.userId,
            severity: 'HIGH',
            eventType: 'AUTH_PIN_SWITCH_LOCKED_ATTEMPT',
            entityType: 'Session',
            entityId: principal.sessionId,
          });
          throw new ApiException(
            ERROR_CODES.PIN_LOCKED,
            HttpStatus.TOO_MANY_REQUESTS,
            undefined,
            {
              lockedUntil: new Date(lockedUntilMs).toISOString(),
              retryAfterSeconds: Math.max(
                1,
                Math.ceil((lockedUntilMs - Date.now()) / 1000),
              ),
            },
          );
        }
      }
    }

    const outcome = await this.prisma.withTenantTransaction(
      principal.tenantId,
      async (tx) => {
        const now = new Date();

        if (input.userId) {
          await tx.$executeRaw`
            SELECT id FROM users
            WHERE tenant_id = ${principal.tenantId}::uuid
              AND branch_id = ${principal.branchId}::uuid
              AND id = ${input.userId}::uuid
              AND is_active = true
              AND deleted_at IS NULL
            FOR UPDATE
          `;

          const target = await tx.user.findFirst({
            where: {
              id: input.userId,
              tenantId: principal.tenantId,
              branchId: principal.branchId,
              isActive: true,
              deletedAt: null,
            },
            include: { branch: true },
          });

          if (!target || !target.pinHash) {
            return { kind: 'INVALID_PIN' as const, remainingAttempts: 0 };
          }

          if (target.pinLockedUntil && target.pinLockedUntil.getTime() > now.getTime()) {
            await this.audit.recordInTx(tx, {
              tenantId: principal.tenantId,
              branchId: principal.branchId,
              actorUserId: principal.userId,
              severity: 'HIGH',
              eventType: 'AUTH_PIN_SWITCH_LOCKED_ATTEMPT',
              entityType: 'User',
              entityId: target.id,
            });
            return {
              kind: 'LOCKED' as const,
              lockedUntil: target.pinLockedUntil,
            };
          }

          const matches = await argon2.verify(target.pinHash, input.pin);
          if (!matches) {
            const expired =
              target.pinLockedUntil !== null &&
              target.pinLockedUntil.getTime() <= now.getTime();
            const nextAttempts = (expired ? 0 : target.pinFailedAttempts) + 1;
            const shouldLock = nextAttempts >= PIN_MAX_FAILED_ATTEMPTS;
            const lockedUntil = shouldLock
              ? new Date(now.getTime() + PIN_LOCK_DURATION_MS)
              : null;

            await tx.user.update({
              where: { id: target.id },
              data: {
                pinFailedAttempts: nextAttempts,
                pinLockedUntil: lockedUntil,
              },
            });

            await this.audit.recordInTx(tx, {
              tenantId: principal.tenantId,
              branchId: principal.branchId,
              actorUserId: principal.userId,
              severity: shouldLock ? 'HIGH' : 'WARN',
              eventType: shouldLock
                ? 'AUTH_PIN_SWITCH_LOCKED'
                : 'AUTH_PIN_SWITCH_FAILED',
              entityType: 'User',
              entityId: target.id,
              payload: {
                failedAttempts: nextAttempts,
                lockedUntil: lockedUntil?.toISOString() ?? null,
              },
            });

            if (lockedUntil) {
              return { kind: 'LOCKED' as const, lockedUntil };
            }
            return {
              kind: 'INVALID_PIN' as const,
              remainingAttempts: PIN_MAX_FAILED_ATTEMPTS - nextAttempts,
            };
          }

          await tx.user.update({
            where: { id: target.id },
            data: { pinFailedAttempts: 0, pinLockedUntil: null },
          });

          await this.audit.recordInTx(tx, {
            tenantId: principal.tenantId,
            branchId: principal.branchId,
            actorUserId: target.id,
            severity: 'INFO',
            eventType: 'AUTH_PIN_SWITCH',
            entityType: 'User',
            entityId: target.id,
            payload: {
              fromUserId: principal.userId,
              toUserId: target.id,
              toRole: target.role,
            },
          });

          return { kind: 'OK' as const, target };
        }

        // PIN-only fast switch across active branch staff
        const branchUsers = await tx.user.findMany({
          where: {
            tenantId: principal.tenantId,
            branchId: principal.branchId,
            isActive: true,
            deletedAt: null,
            pinHash: { not: null },
          },
          include: { branch: true },
          orderBy: { id: 'asc' },
        });

        let matched: (typeof branchUsers)[number] | null = null;
        for (const candidate of branchUsers) {
          if (candidate.pinHash && (await argon2.verify(candidate.pinHash, input.pin))) {
            matched = candidate;
            break;
          }
        }

        if (!matched) {
          await this.audit.recordInTx(tx, {
            tenantId: principal.tenantId,
            branchId: principal.branchId,
            actorUserId: principal.userId,
            severity: 'WARN',
            eventType: 'AUTH_PIN_SWITCH_FAILED',
            entityType: 'Session',
            entityId: principal.sessionId,
          });
          return { kind: 'PIN_ONLY_FAILED' as const };
        }

        if (matched.pinLockedUntil && matched.pinLockedUntil.getTime() > now.getTime()) {
          await this.audit.recordInTx(tx, {
            tenantId: principal.tenantId,
            branchId: principal.branchId,
            actorUserId: principal.userId,
            severity: 'HIGH',
            eventType: 'AUTH_PIN_SWITCH_LOCKED_ATTEMPT',
            entityType: 'User',
            entityId: matched.id,
          });
          return {
            kind: 'LOCKED' as const,
            lockedUntil: matched.pinLockedUntil,
          };
        }

        await tx.user.update({
          where: { id: matched.id },
          data: { pinFailedAttempts: 0, pinLockedUntil: null },
        });

        await this.audit.recordInTx(tx, {
          tenantId: principal.tenantId,
          branchId: principal.branchId,
          actorUserId: matched.id,
          severity: 'INFO',
          eventType: 'AUTH_PIN_SWITCH',
          entityType: 'User',
          entityId: matched.id,
          payload: {
            fromUserId: principal.userId,
            toUserId: matched.id,
            toRole: matched.role,
          },
        });

        return { kind: 'OK' as const, target: matched };
      },
    );

    if (outcome.kind === 'PIN_ONLY_FAILED') {
      const fails = await this.redis.client.incr(failKey);
      if (fails === 1) {
        await this.redis.client.pexpire(failKey, PIN_LOCK_DURATION_MS);
      }
      if (fails >= PIN_MAX_FAILED_ATTEMPTS) {
        const lockedUntilMs = Date.now() + PIN_LOCK_DURATION_MS;
        await this.redis.client.set(
          lockKey,
          String(lockedUntilMs),
          'PX',
          PIN_LOCK_DURATION_MS,
        );
        await this.redis.client.del(failKey);
        throw new ApiException(
          ERROR_CODES.PIN_LOCKED,
          HttpStatus.TOO_MANY_REQUESTS,
          undefined,
          {
            lockedUntil: new Date(lockedUntilMs).toISOString(),
            retryAfterSeconds: Math.ceil(PIN_LOCK_DURATION_MS / 1000),
          },
        );
      }
      throw new ApiException(
        ERROR_CODES.INVALID_PIN,
        HttpStatus.UNAUTHORIZED,
        undefined,
        { remainingAttempts: PIN_MAX_FAILED_ATTEMPTS - fails },
      );
    }

    if (outcome.kind === 'LOCKED') {
      throw new ApiException(
        ERROR_CODES.PIN_LOCKED,
        HttpStatus.TOO_MANY_REQUESTS,
        undefined,
        {
          lockedUntil: outcome.lockedUntil.toISOString(),
          retryAfterSeconds: Math.max(
            1,
            Math.ceil((outcome.lockedUntil.getTime() - Date.now()) / 1000),
          ),
        },
      );
    }

    if (outcome.kind === 'INVALID_PIN') {
      throw new ApiException(
        ERROR_CODES.INVALID_PIN,
        HttpStatus.UNAUTHORIZED,
        undefined,
        { remainingAttempts: outcome.remainingAttempts },
      );
    }

    await this.redis.client.del(failKey);
    await this.redis.client.del(lockKey);

    return this.issueTokenPair({
      sessionId: principal.sessionId,
      tenant,
      branch: outcome.target.branch,
      user: outcome.target,
    });
  }

  private async issueTokenPair(params: {
    sessionId: string;
    tenant: {
      id: string;
      slug: string;
      shortCode: string;
      name: string;
      brandAccentHex: string;
      logoUrl: string | null;
    };
    branch: {
      id: string;
      slug: string;
      name: string;
      businessDayStartHour: number;
      timezone: string;
    };
    user: {
      id: string;
      tenantId: string;
      branchId: string;
      fullName: string;
      email: string | null;
      phoneE164: string;
      role: 'ADMIN' | 'WAITER' | 'KITCHEN';
      permissions: unknown;
    };
  }): Promise<AuthResponseDto> {
    const env = getAppEnv();
    const accessJti = randomUUID();
    const refreshJti = randomUUID();
    const permissions = normalizePermissions(params.user.permissions);

    const accessPayload: AccessJwtPayload = {
      type: 'access',
      sub: params.user.id,
      tenantId: params.tenant.id,
      branchId: params.branch.id,
      sessionId: params.sessionId,
      jti: accessJti,
      role: params.user.role,
      permissions,
    };

    const refreshPayload: RefreshJwtPayload = {
      type: 'refresh',
      sub: params.user.id,
      tenantId: params.tenant.id,
      branchId: params.branch.id,
      sessionId: params.sessionId,
      jti: refreshJti,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: env.JWT_ACCESS_SECRET,
        expiresIn: env.JWT_ACCESS_TTL_SECONDS,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: env.JWT_REFRESH_SECRET,
        expiresIn: env.JWT_REFRESH_TTL_SECONDS,
      }),
    ]);

    const nowIso = new Date().toISOString();
    const sessionRecord: RedisAuthSession = {
      userId: params.user.id,
      tenantId: params.tenant.id,
      branchId: params.branch.id,
      refreshJti,
      accessJti,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await this.redis.client.set(
      authSessionRedisKey(params.tenant.id, params.sessionId),
      JSON.stringify(sessionRecord),
      'EX',
      env.JWT_REFRESH_TTL_SECONDS,
    );

    return {
      accessToken,
      refreshToken,
      expiresInSeconds: env.JWT_ACCESS_TTL_SECONDS,
      user: this.toUserDto(params.user),
      tenant: this.toTenantDto(params.tenant),
      branch: this.toBranchDto(params.branch),
    };
  }

  private toUserDto(user: {
    id: string;
    tenantId: string;
    branchId: string;
    fullName: string;
    email: string | null;
    phoneE164: string;
    role: 'ADMIN' | 'WAITER' | 'KITCHEN';
    permissions: unknown;
  }): AuthenticatedUserDto {
    return {
      id: user.id,
      tenantId: user.tenantId,
      branchId: user.branchId,
      fullName: user.fullName,
      email: user.email,
      phoneE164: user.phoneE164,
      role: user.role,
      permissions: normalizePermissions(user.permissions),
    };
  }

  private toTenantDto(tenant: {
    id: string;
    slug: string;
    shortCode: string;
    name: string;
    brandAccentHex: string;
    logoUrl: string | null;
  }): TenantSummaryDto {
    return {
      id: tenant.id,
      slug: tenant.slug,
      shortCode: tenant.shortCode,
      name: tenant.name,
      brandAccentHex: tenant.brandAccentHex,
      logoUrl: tenant.logoUrl,
    };
  }

  private toBranchDto(branch: {
    id: string;
    slug: string;
    name: string;
    businessDayStartHour: number;
    timezone: string;
  }): BranchSummaryDto {
    return {
      id: branch.id,
      slug: branch.slug,
      name: branch.name,
      businessDayStartHour: branch.businessDayStartHour,
      timezone: branch.timezone,
    };
  }
}
