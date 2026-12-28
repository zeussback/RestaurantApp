import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { type Prisma, PrismaClient } from '@prisma/client';
import { uuidSchema } from '@cesme/shared';

export interface TenantTransactionOptions {
  maxWait?: number;
  timeout?: number;
  isolationLevel?: Prisma.TransactionIsolationLevel;
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Executes a callback inside a PostgreSQL transaction with `app.current_tenant_id`
   * locally bound (`is_local = true`) so PostgreSQL Row-Level Security (RLS) enforces
   * strict multi-tenant isolation without leaking context across pooled connections.
   */
  async withTenantTransaction<T>(
    tenantId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
    options?: TenantTransactionOptions,
  ): Promise<T> {
    const validatedTenantId = uuidSchema.parse(tenantId);

    return this.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${validatedTenantId}, true)`;
      return fn(tx);
    }, options);
  }

  async ping(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
