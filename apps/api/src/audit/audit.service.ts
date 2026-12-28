import { Injectable } from '@nestjs/common';
import type { AuditSeverity, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

export interface RecordAuditEventInput {
  tenantId: string;
  branchId: string;
  actorUserId?: string | null;
  severity: AuditSeverity;
  eventType: string;
  entityType: string;
  entityId?: string | null;
  payload?: Prisma.InputJsonValue;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async recordInTx(
    tx: Prisma.TransactionClient,
    input: RecordAuditEventInput,
  ): Promise<void> {
    await tx.auditEvent.create({
      data: {
        tenantId: input.tenantId,
        branchId: input.branchId,
        actorUserId: input.actorUserId ?? null,
        severity: input.severity,
        eventType: input.eventType,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        payload: input.payload ?? {},
      },
    });
  }

  async record(input: RecordAuditEventInput): Promise<void> {
    await this.prisma.withTenantTransaction(input.tenantId, async (tx) => {
      await this.recordInTx(tx, input);
    });
  }
}
