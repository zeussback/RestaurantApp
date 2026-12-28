import { randomUUID } from 'node:crypto';
import {
  Controller,
  HttpCode,
  HttpStatus,
  type INestApplication,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { TenantContextGuard } from '../src/auth/guards/tenant-context.guard';
import { Idempotent } from '../src/idempotency/idempotent.decorator';

let executionCount = 0;

@Controller('test-idempotency')
@UseGuards(JwtAuthGuard, TenantContextGuard)
class IdempotencyProbeController {
  @Post('charge')
  @HttpCode(HttpStatus.CREATED)
  @Idempotent({ required: true })
  async charge() {
    executionCount += 1;
    await new Promise((resolve) => setTimeout(resolve, 120));
    return {
      operationId: randomUUID(),
      executionSequence: executionCount,
    };
  }

  @Post('other')
  @HttpCode(HttpStatus.OK)
  @Idempotent({ required: true })
  async other() {
    return { ok: true };
  }
}

describe('X-Idempotency-Key Concurrency & Replay Protection', () => {
  let app: INestApplication;
  let adminPrisma: PrismaClient;
  let accessToken: string;

  const tenantId = randomUUID();
  const branchId = randomUUID();
  const userId = randomUUID();
  const slug = `idem-test-${tenantId.slice(0, 8)}`;

  beforeAll(async () => {
    adminPrisma = new PrismaClient({
      datasources: { db: { url: process.env.DIRECT_DATABASE_URL } },
    });
    await adminPrisma.$connect();

    const pwHash = await argon2.hash('IdemPass2026', { type: argon2.argon2id });
    await adminPrisma.tenant.create({
      data: {
        id: tenantId,
        slug,
        shortCode: `ID${tenantId.slice(0, 6).toUpperCase()}`,
        name: 'Idempotency Test Venue',
        kvkkText: 'KVKK',
        kvkkVersion: 'v1.0',
      },
    });
    await adminPrisma.branch.create({
      data: {
        id: branchId,
        tenantId,
        slug: 'ana-sube',
        name: 'Ana Şube',
      },
    });
    await adminPrisma.user.create({
      data: {
        id: userId,
        tenantId,
        branchId,
        fullName: 'Idem Admin',
        email: `admin@${slug}.local`,
        phoneE164: '+905390000001',
        passwordHash: pwHash,
        role: 'ADMIN',
      },
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [IdempotencyProbeController],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantSlug: slug,
        identifier: `admin@${slug}.local`,
        password: 'IdemPass2026',
      })
      .expect(200);
    accessToken = loginRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();

    await adminPrisma.$executeRaw`ALTER TABLE "audit_events" DISABLE TRIGGER trg_audit_events_append_only`;
    try {
      await adminPrisma.auditEvent.deleteMany({ where: { tenantId } });
    } finally {
      await adminPrisma.$executeRaw`ALTER TABLE "audit_events" ENABLE TRIGGER trg_audit_events_append_only`;
    }
    await adminPrisma.idempotencyRecord.deleteMany({ where: { tenantId } });
    await adminPrisma.user.deleteMany({ where: { tenantId } });
    await adminPrisma.branch.deleteMany({ where: { tenantId } });
    await adminPrisma.tenant.deleteMany({ where: { id: tenantId } });
    await adminPrisma.$disconnect();
  });

  beforeEach(() => {
    executionCount = 0;
  });

  it('rejects missing or non-UUID X-Idempotency-Key headers', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/test-idempotency/charge')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/test-idempotency/charge')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Idempotency-Key', 'not-a-uuid')
      .expect(400);

    expect(executionCount).toBe(0);
  });

  it('processes 5 parallel requests with the same X-Idempotency-Key strictly ONCE and replays identical responses', async () => {
    const key = randomUUID();

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app.getHttpServer())
          .post('/api/v1/test-idempotency/charge')
          .set('Authorization', `Bearer ${accessToken}`)
          .set('X-Idempotency-Key', key),
      ),
    );

    expect(executionCount).toBe(1);

    const firstBody = responses[0]!.body;
    for (const res of responses) {
      expect(res.status).toBe(201);
      expect(res.body).toEqual(firstBody);
    }

    const freshCount = responses.filter(
      (r) => r.headers['x-idempotency-replayed'] === 'false',
    ).length;
    const replayedCount = responses.filter(
      (r) => r.headers['x-idempotency-replayed'] === 'true',
    ).length;
    expect(freshCount).toBe(1);
    expect(replayedCount).toBe(4);

    // Subsequent sequential retry also replays without re-executing handler
    const retryRes = await request(app.getHttpServer())
      .post('/api/v1/test-idempotency/charge')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Idempotency-Key', key)
      .expect(201);
    expect(retryRes.headers['x-idempotency-replayed']).toBe('true');
    expect(retryRes.body).toEqual(firstBody);
    expect(executionCount).toBe(1);

    // Reusing the same key against a different endpoint returns 409 CONFLICT
    await request(app.getHttpServer())
      .post('/api/v1/test-idempotency/other')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Idempotency-Key', key)
      .expect(409);
  });
});
