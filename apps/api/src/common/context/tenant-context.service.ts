import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import type { UserPermissions, UserRole } from '@cesme/shared';

export interface TenantRequestContext {
  tenantId: string;
  branchId: string;
  userId: string;
  sessionId: string;
  role: UserRole;
  permissions: UserPermissions;
}

@Injectable()
export class TenantContextService {
  private readonly storage = new AsyncLocalStorage<TenantRequestContext>();

  enterWith(context: TenantRequestContext): void {
    this.storage.enterWith(context);
  }

  run<T>(context: TenantRequestContext, fn: () => T): T {
    return this.storage.run(context, fn);
  }

  get(): TenantRequestContext | undefined {
    return this.storage.getStore();
  }

  getRequired(): TenantRequestContext {
    const ctx = this.storage.getStore();
    if (!ctx) {
      throw new Error('TenantRequestContext mevcut değil');
    }
    return ctx;
  }
}
