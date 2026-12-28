import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  type ManagerPinVerificationDto,
  pinSchema,
} from '@cesme/shared';
import * as argon2 from 'argon2';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/errors/api-exception';
import { PrismaService } from '../database/prisma.service';
import { PIN_LOCK_DURATION_MS, PIN_MAX_FAILED_ATTEMPTS } from './auth.constants';

export interface VerifyManagerPinOptions {
  actorUserId?: string | null;
  managerUserId?: string;
  action?: string;
  reason?: string;
}

type ManagerPinOutcome =
  | {
      status: 'VERIFIED';
      result: ManagerPinVerificationDto;
    }
  | {
      status: 'LOCKED';
      lockedUntil: Date;
    }
  | {
      status: 'INVALID';
      remainingAttempts: number;
    }
  | {
      status: 'NO_ADMIN_CONFIGURED';
    };

@Injectable()
export class ManagerPinService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Reusable Manager PIN verification service for sensitive actions
   * (force checkout, order void/comp, manual discount).
   *
   * Guarantees:
   * - Runs inside PostgreSQL RLS tenant transaction (`withTenantTransaction`).
   * - Acquires `FOR UPDATE` row locks on candidate ADMIN records to avoid concurrent brute-force races.
   * - Commits failed attempt counters, 5-minute lockouts, and immutable `audit_events` BEFORE throwing.
   */
  async verifyManagerPin(
    tenantId: string,
    branchId: string,
    rawPin: string,
    options?: VerifyManagerPinOptions,
  ): Promise<ManagerPinVerificationDto> {
    const parsedPin = pinSchema.safeParse(rawPin);
    if (!parsedPin.success) {
      throw new ApiException(ERROR_CODES.INVALID_PIN, HttpStatus.UNAUTHORIZED);
    }
    const pin = parsedPin.data;

    const outcome = await this.prisma.withTenantTransaction<ManagerPinOutcome>(
      tenantId,
      async (tx) => {
        const now = new Date();

        // Lock active ADMIN user rows in this branch in deterministic ID order to prevent races & deadlocks.
        if (options?.managerUserId) {
          await tx.$executeRaw`
            SELECT id FROM users
            WHERE tenant_id = ${tenantId}::uuid
              AND branch_id = ${branchId}::uuid
              AND id = ${options.managerUserId}::uuid
              AND role = 'ADMIN'::"UserRole"
              AND is_active = true
              AND deleted_at IS NULL
            ORDER BY id ASC
            FOR UPDATE
          `;
        } else {
          await tx.$executeRaw`
            SELECT id FROM users
            WHERE tenant_id = ${tenantId}::uuid
              AND branch_id = ${branchId}::uuid
              AND role = 'ADMIN'::"UserRole"
              AND is_active = true
              AND deleted_at IS NULL
            ORDER BY id ASC
            FOR UPDATE
          `;
        }

        const candidates = await tx.user.findMany({
          where: {
            tenantId,
            branchId,
            role: 'ADMIN',
            isActive: true,
            deletedAt: null,
            ...(options?.managerUserId ? { id: options.managerUserId } : {}),
          },
          orderBy: { id: 'asc' },
        });

        const withPin = candidates.filter((u) => Boolean(u.pinHash));
        if (withPin.length === 0) {
          await this.audit.recordInTx(tx, {
            tenantId,
            branchId,
            actorUserId: options?.actorUserId ?? null,
            severity: 'WARN',
            eventType: 'MANAGER_PIN_NOT_CONFIGURED',
            entityType: 'Branch',
            entityId: branchId,
            payload: {
              action: options?.action ?? null,
            },
          });
          return { status: 'NO_ADMIN_CONFIGURED' };
        }

        // Check whether all candidates are currently locked before even testing
        const activeLocks = withPin
          .map((u) => u.pinLockedUntil)
          .filter((d): d is Date => d !== null && d.getTime() > now.getTime());

        // Find matching admin via argon2 (also detect if a matching admin is currently locked)
        let matchedAdmin: (typeof withPin)[number] | null = null;
        for (const admin of withPin) {
          if (admin.pinHash && (await argon2.verify(admin.pinHash, pin))) {
            matchedAdmin = admin;
            break;
          }
        }

        if (matchedAdmin) {
          if (
            matchedAdmin.pinLockedUntil &&
            matchedAdmin.pinLockedUntil.getTime() > now.getTime()
          ) {
            await this.audit.recordInTx(tx, {
              tenantId,
              branchId,
              actorUserId: options?.actorUserId ?? matchedAdmin.id,
              severity: 'HIGH',
              eventType: 'MANAGER_PIN_LOCKED_ATTEMPT',
              entityType: 'User',
              entityId: matchedAdmin.id,
              payload: {
                action: options?.action ?? null,
                lockedUntil: matchedAdmin.pinLockedUntil.toISOString(),
              },
            });
            return {
              status: 'LOCKED',
              lockedUntil: matchedAdmin.pinLockedUntil,
            };
          }

          await tx.user.update({
            where: { id: matchedAdmin.id },
            data: {
              pinFailedAttempts: 0,
              pinLockedUntil: null,
            },
          });

          await this.audit.recordInTx(tx, {
            tenantId,
            branchId,
            actorUserId: options?.actorUserId ?? matchedAdmin.id,
            severity: 'INFO',
            eventType: 'MANAGER_PIN_VERIFIED',
            entityType: 'User',
            entityId: matchedAdmin.id,
            payload: {
              managerId: matchedAdmin.id,
              managerName: matchedAdmin.fullName,
              action: options?.action ?? null,
              reason: options?.reason ?? null,
            },
          });

          return {
            status: 'VERIFIED',
            result: {
              verified: true,
              manager: {
                id: matchedAdmin.id,
                fullName: matchedAdmin.fullName,
                role: matchedAdmin.role,
              },
              verifiedAt: now.toISOString(),
            },
          };
        }

        // No candidate matched the supplied PIN.
        if (activeLocks.length === withPin.length) {
          const soonestUnlock = activeLocks.sort(
            (a, b) => a.getTime() - b.getTime(),
          )[0]!;
          await this.audit.recordInTx(tx, {
            tenantId,
            branchId,
            actorUserId: options?.actorUserId ?? null,
            severity: 'HIGH',
            eventType: 'MANAGER_PIN_LOCKED_ATTEMPT',
            entityType: 'Branch',
            entityId: branchId,
            payload: {
              action: options?.action ?? null,
              lockedUntil: soonestUnlock.toISOString(),
            },
          });
          return {
            status: 'LOCKED',
            lockedUntil: soonestUnlock,
          };
        }

        // Increment failed attempt counter for unlocked candidate admin(s) and lock at 5 failures.
        let latestLockedUntil: Date | null = null;
        let minRemaining = PIN_MAX_FAILED_ATTEMPTS;

        for (const admin of withPin) {
          if (admin.pinLockedUntil && admin.pinLockedUntil.getTime() > now.getTime()) {
            continue;
          }
          const expiredLock =
            admin.pinLockedUntil !== null &&
            admin.pinLockedUntil.getTime() <= now.getTime();
          const baseAttempts = expiredLock ? 0 : admin.pinFailedAttempts;
          const nextAttempts = baseAttempts + 1;
          const shouldLock = nextAttempts >= PIN_MAX_FAILED_ATTEMPTS;
          const lockUntil = shouldLock
            ? new Date(now.getTime() + PIN_LOCK_DURATION_MS)
            : null;

          await tx.user.update({
            where: { id: admin.id },
            data: {
              pinFailedAttempts: nextAttempts,
              pinLockedUntil: lockUntil,
            },
          });

          if (lockUntil) {
            latestLockedUntil = lockUntil;
            minRemaining = 0;
          } else {
            minRemaining = Math.min(
              minRemaining,
              PIN_MAX_FAILED_ATTEMPTS - nextAttempts,
            );
          }

          await this.audit.recordInTx(tx, {
            tenantId,
            branchId,
            actorUserId: options?.actorUserId ?? null,
            severity: shouldLock ? 'HIGH' : 'WARN',
            eventType: shouldLock ? 'MANAGER_PIN_LOCKED' : 'MANAGER_PIN_FAILED',
            entityType: 'User',
            entityId: admin.id,
            payload: {
              failedAttempts: nextAttempts,
              action: options?.action ?? null,
              lockedUntil: lockUntil?.toISOString() ?? null,
            },
          });
        }

        if (latestLockedUntil) {
          return {
            status: 'LOCKED',
            lockedUntil: latestLockedUntil,
          };
        }

        return {
          status: 'INVALID',
          remainingAttempts: minRemaining,
        };
      },
    );

    if (outcome.status === 'VERIFIED') {
      return outcome.result;
    }

    if (outcome.status === 'NO_ADMIN_CONFIGURED') {
      throw new ApiException(
        ERROR_CODES.PIN_NOT_CONFIGURED,
        HttpStatus.FORBIDDEN,
      );
    }

    if (outcome.status === 'LOCKED') {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((outcome.lockedUntil.getTime() - Date.now()) / 1000),
      );
      throw new ApiException(
        ERROR_CODES.PIN_LOCKED,
        HttpStatus.TOO_MANY_REQUESTS,
        undefined,
        {
          lockedUntil: outcome.lockedUntil.toISOString(),
          retryAfterSeconds,
        },
      );
    }

    throw new ApiException(
      ERROR_CODES.INVALID_PIN,
      HttpStatus.UNAUTHORIZED,
      undefined,
      {
        remainingAttempts: outcome.remainingAttempts,
      },
    );
  }
}
