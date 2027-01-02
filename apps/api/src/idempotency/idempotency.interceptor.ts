import { randomUUID } from 'node:crypto';
import {
  type CallHandler,
  type ExecutionContext,
  HttpStatus,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { ERROR_CODES, uuidSchema } from '@cesme/shared';
import type { Response } from 'express';
import { type Observable, defer, lastValueFrom } from 'rxjs';
import { ApiException } from '../common/errors/api-exception';
import type { AuthenticatedRequest } from '../common/types/request.types';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';
import {
  IDEMPOTENCY_METADATA_KEY,
  type IdempotentOptions,
} from './idempotent.decorator';

const LOCK_TTL_MS = 30_000;
const WAIT_TIMEOUT_MS = 5_000;
const POLL_INTERVAL_MS = 40;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const config = this.reflector.getAllAndOverride<
      Required<IdempotentOptions> | undefined
    >(IDEMPOTENCY_METADATA_KEY, [context.getHandler(), context.getClass()]);

    if (!config) {
      return next.handle();
    }

    return defer(() => this.executeIdempotent(context, next, config));
  }

  private async executeIdempotent(
    context: ExecutionContext,
    next: CallHandler,
    config: Required<IdempotentOptions>,
  ): Promise<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const response = http.getResponse<Response>();

    const rawHeader = request.headers['x-idempotency-key'];
    const headerValue = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

    if (!headerValue || headerValue.trim().length === 0) {
      if (config.required) {
        throw new ApiException(
          ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED,
          HttpStatus.BAD_REQUEST,
        );
      }
      return lastValueFrom(next.handle());
    }

    const parsedKey = uuidSchema.safeParse(headerValue.trim());
    if (!parsedKey.success) {
      throw new ApiException(
        ERROR_CODES.INVALID_IDEMPOTENCY_KEY,
        HttpStatus.BAD_REQUEST,
      );
    }

    const idempotencyKey = parsedKey.data;
    const tenantId = request.tenantContext?.tenantId ?? request.user?.tenantId;
    if (!tenantId) {
      throw new ApiException(
        ERROR_CODES.TENANT_CONTEXT_MISSING,
        HttpStatus.UNAUTHORIZED,
      );
    }

    const routePath =
      typeof request.route?.path === 'string' ? request.route.path : request.path;
    const endpoint = `${request.method.toUpperCase()} ${request.baseUrl}${routePath}`;

    // Fast path: check persisted PostgreSQL record
    const existing = await this.findActiveRecord(tenantId, idempotencyKey);
    if (existing) {
      return this.replayRecord(existing, endpoint, response);
    }

    // Distributed lock in Redis to serialize parallel requests with identical key
    const lockKey = `idempotency:lock:${tenantId}:${idempotencyKey}`;
    const lockToken = randomUUID();
    const acquired = await this.redis.acquireLock(lockKey, lockToken, LOCK_TTL_MS);

    if (!acquired) {
      const deadline = Date.now() + WAIT_TIMEOUT_MS;
      while (Date.now() < deadline) {
        await sleep(POLL_INTERVAL_MS);
        const committed = await this.findActiveRecord(tenantId, idempotencyKey);
        if (committed) {
          return this.replayRecord(committed, endpoint, response);
        }
        const stillLocked = await this.redis.client.exists(lockKey);
        if (!stillLocked) {
          // Prior leader finished or failed without saving; try taking leadership once
          const retried = await this.redis.acquireLock(lockKey, lockToken, LOCK_TTL_MS);
          if (retried) {
            return this.runAsLeader({
              tenantId,
              idempotencyKey,
              endpoint,
              lockKey,
              lockToken,
              ttlSeconds: config.ttlSeconds,
              next,
              response,
            });
          }
        }
      }

      throw new ApiException(
        ERROR_CODES.IDEMPOTENCY_IN_PROGRESS,
        HttpStatus.CONFLICT,
      );
    }

    return this.runAsLeader({
      tenantId,
      idempotencyKey,
      endpoint,
      lockKey,
      lockToken,
      ttlSeconds: config.ttlSeconds,
      next,
      response,
    });
  }

  private async runAsLeader(params: {
    tenantId: string;
    idempotencyKey: string;
    endpoint: string;
    lockKey: string;
    lockToken: string;
    ttlSeconds: number;
    next: CallHandler;
    response: Response;
  }): Promise<unknown> {
    try {
      // Double-check PostgreSQL after acquiring Redis lock
      const existing = await this.findActiveRecord(
        params.tenantId,
        params.idempotencyKey,
      );
      if (existing) {
        return this.replayRecord(existing, params.endpoint, params.response);
      }

      const result = await lastValueFrom(params.next.handle());
      const statusCode = params.response.statusCode || HttpStatus.OK;
      const serializedBody =
        result === undefined ? null : JSON.parse(JSON.stringify(result));
      const expiresAt = new Date(Date.now() + params.ttlSeconds * 1000);

      try {
        await this.prisma.withTenantTransaction(params.tenantId, (tx) =>
          tx.idempotencyRecord.create({
            data: {
              tenantId: params.tenantId,
              idempotencyKey: params.idempotencyKey,
              endpoint: params.endpoint,
              responseStatus: statusCode,
              responseBody: serializedBody as Prisma.InputJsonValue,
              expiresAt,
            },
          }),
        );
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002'
        ) {
          const raceWinner = await this.findActiveRecord(
            params.tenantId,
            params.idempotencyKey,
          );
          if (raceWinner) {
            return this.replayRecord(raceWinner, params.endpoint, params.response);
          }
        }
        throw err;
      }

      params.response.setHeader('X-Idempotency-Replayed', 'false');
      return result;
    } finally {
      await this.redis.releaseLock(params.lockKey, params.lockToken);
    }
  }

  private async findActiveRecord(tenantId: string, idempotencyKey: string) {
    return this.prisma.withTenantTransaction(tenantId, async (tx) => {
      const record = await tx.idempotencyRecord.findUnique({
        where: {
          tenantId_idempotencyKey: {
            tenantId,
            idempotencyKey,
          },
        },
      });
      if (!record || record.expiresAt.getTime() <= Date.now()) {
        return null;
      }
      return record;
    });
  }

  private replayRecord(
    record: { endpoint: string; responseStatus: number; responseBody: unknown },
    endpoint: string,
    response: Response,
  ): unknown {
    if (record.endpoint !== endpoint) {
      throw new ApiException(
        ERROR_CODES.IDEMPOTENCY_KEY_CONFLICT,
        HttpStatus.CONFLICT,
      );
    }
    response.status(record.responseStatus);
    response.setHeader('X-Idempotency-Replayed', 'true');
    return record.responseBody;
  }
}
