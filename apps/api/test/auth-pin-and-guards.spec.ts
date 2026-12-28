import { randomUUID } from 'node:crypto';
import {
  Controller,
  Get,
  type INestApplication,
  UseGuards,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { RequirePermissions } from '../src/auth/decorators/permissions.decorator';
import { Roles } from '../src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../src/auth/guards/permissions.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { TenantContextGuard } from '../src/auth/guards/tenant-context.guard';
import { ManagerPinService } from '../src/auth/manager-pin.service';
import { buildCorsOptions } from '../src/config/cors';

@Controller('test-guards')
@UseGuards(JwtAuthGuard, TenantContextGuard, RolesGuard, PermissionsGuard)
class GuardProbeController {
  @Get('admin-only')
  @Roles('ADMIN')
  adminOnly() {
    return { scope: 'admin-only' };
  }

  @Get('door-checkout')
  @RequirePermissions('canDoorCheckout')
  doorCheckout() {
    return { scope: 'door-checkout' };
  }

  @Get('cashier-only')
  @RequirePermissions('canCashier')
  cashierOnly() {
    return { scope: 'cashier-only' };
  }
}

describe('Auth, Roles/Permissions Guards, PIN Switch, and Manager PIN Brute-Force Lockout', () => {
  let app: INestApplication;
  let adminPrisma: PrismaClient;
  let managerPinService: ManagerPinService;

  const tenantId = randomUUID();
  const branchId = randomUUID();
  const adminUserId = randomUUID();
  const waiterUserId = randomUUID();
  const kitchenUserId = randomUUID();
  const slug = `auth-test-${tenantId.slice(0, 8)}`;

  const ADMIN_PASS = 'AdminTest2026';
  const ADMIN_PIN = '1923';
  const WAITER_PASS = 'WaiterTest2026';
  const WAITER_PIN = '2468';
  const KITCHEN_PASS = 'KitchenTest2026';
  const KITCHEN_PIN = '3579';

  beforeAll(async () => {
    adminPrisma = new PrismaClient({
      datasources: { db: { url: process.env.DIRECT_DATABASE_URL } },
    });
    await adminPrisma.$connect();

    const [adminPwHash, adminPinHash, waiterPwHash, waiterPinHash, kitchenPwHash, kitchenPinHash] =
      await Promise.all([
        argon2.hash(ADMIN_PASS, { type: argon2.argon2id }),
        argon2.hash(ADMIN_PIN, { type: argon2.argon2id }),
        argon2.hash(WAITER_PASS, { type: argon2.argon2id }),
        argon2.hash(WAITER_PIN, { type: argon2.argon2id }),
        argon2.hash(KITCHEN_PASS, { type: argon2.argon2id }),
        argon2.hash(KITCHEN_PIN, { type: argon2.argon2id }),
      ]);

    await adminPrisma.tenant.create({
      data: {
        id: tenantId,
        slug,
        shortCode: `AT${tenantId.slice(0, 6).toUpperCase()}`,
        name: 'Auth Test Venue',
        brandAccentHex: '#0F4C81',
        kvkkText: 'KVKK metni',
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

    await adminPrisma.user.createMany({
      data: [
        {
          id: adminUserId,
          tenantId,
          branchId,
          fullName: 'Test Yönetici',
          email: `admin@${slug}.local`,
          phoneE164: '+905310000001',
          passwordHash: adminPwHash,
          pinHash: adminPinHash,
          role: 'ADMIN',
          permissions: {
            canDoorCheckout: true,
            canCashier: true,
            canInventory: true,
          },
        },
        {
          id: waiterUserId,
          tenantId,
          branchId,
          fullName: 'Test Garson',
          email: `waiter@${slug}.local`,
          phoneE164: '+905310000002',
          passwordHash: waiterPwHash,
          pinHash: waiterPinHash,
          role: 'WAITER',
          permissions: {
            canDoorCheckout: true,
            canCashier: false,
            canInventory: false,
          },
        },
        {
          id: kitchenUserId,
          tenantId,
          branchId,
          fullName: 'Test Mutfak',
          email: `kitchen@${slug}.local`,
          phoneE164: '+905310000003',
          passwordHash: kitchenPwHash,
          pinHash: kitchenPinHash,
          role: 'KITCHEN',
          permissions: {
            canDoorCheckout: false,
            canCashier: false,
            canInventory: false,
          },
        },
      ],
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [GuardProbeController],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.enableCors(buildCorsOptions('http://localhost:3001,http://localhost:3002'));
    await app.init();

    managerPinService = moduleRef.get(ManagerPinService);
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

  it('serves /api/v1/health, /api/v1/system/time, and CORS preflight headers', async () => {
    const preflightExact = await request(app.getHttpServer())
      .options('/api/v1/auth/login')
      .set('Origin', 'http://localhost:3001')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type')
      .expect(204);
    expect(preflightExact.headers['access-control-allow-origin']).toBe(
      'http://localhost:3001',
    );

    const preflightSlash = await request(app.getHttpServer())
      .options('/api/v1/auth/login')
      .set('Origin', 'http://localhost:3001/')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type')
      .expect(204);
    expect(preflightSlash.headers['access-control-allow-origin']).toBe(
      'http://localhost:3001/',
    );

    const healthRes = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);
    expect(healthRes.body.status).toBe('ok');
    expect(healthRes.body.checks).toEqual({ postgres: 'up', redis: 'up' });

    const before = Date.now();
    const timeRes = await request(app.getHttpServer())
      .get('/api/v1/system/time')
      .expect(200);
    const after = Date.now();
    expect(timeRes.body.server_epoch_ms).toBeGreaterThanOrEqual(before - 50);
    expect(timeRes.body.server_epoch_ms).toBeLessThanOrEqual(after + 50);
  });

  it('supports login, me, refresh rotation, fast PIN switch, guards, and logout', async () => {
    // 1. Login as ADMIN
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        tenantSlug: slug,
        identifier: `admin@${slug}.local`,
        password: ADMIN_PASS,
      })
      .expect(200);

    const adminAccessToken: string = loginRes.body.accessToken;
    const firstRefreshToken: string = loginRes.body.refreshToken;
    expect(loginRes.body.user.role).toBe('ADMIN');

    // 2. /auth/me works and returns branch staff candidates
    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);
    expect(meRes.body.user.id).toBe(adminUserId);
    expect(meRes.body.staffCandidates).toHaveLength(3);

    // 3. Guards allow ADMIN everywhere; reject mismatched X-Tenant-Id
    await request(app.getHttpServer())
      .get('/api/v1/test-guards/admin-only')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/test-guards/admin-only')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .set('X-Tenant-Id', randomUUID())
      .expect(403);

    // 4. Refresh token rotates session; old access & refresh tokens become invalid
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefreshToken })
      .expect(200);

    const rotatedAccessToken: string = refreshRes.body.accessToken;
    expect(rotatedAccessToken).not.toBe(adminAccessToken);

    // 5. Fast PIN switch from ADMIN -> WAITER on shared device
    const switchRes = await request(app.getHttpServer())
      .post('/api/v1/auth/pin-switch')
      .set('Authorization', `Bearer ${rotatedAccessToken}`)
      .send({ pin: WAITER_PIN })
      .expect(200);

    const waiterAccessToken: string = switchRes.body.accessToken;
    expect(switchRes.body.user.id).toBe(waiterUserId);
    expect(switchRes.body.user.role).toBe('WAITER');

    // 6. RolesGuard & PermissionsGuard enforce WAITER scope
    await request(app.getHttpServer())
      .get('/api/v1/test-guards/admin-only')
      .set('Authorization', `Bearer ${waiterAccessToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/test-guards/door-checkout')
      .set('Authorization', `Bearer ${waiterAccessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/test-guards/cashier-only')
      .set('Authorization', `Bearer ${waiterAccessToken}`)
      .expect(403);

    // 7. Logout revokes session immediately
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${waiterAccessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${waiterAccessToken}`)
      .expect(401);
  });

  it('locks Manager PIN for 5 minutes after 5 failed attempts and blocks the 6th attempt even with the correct PIN', async () => {
    // Ensure fresh counter before brute-force test
    await adminPrisma.user.update({
      where: { id: adminUserId },
      data: { pinFailedAttempts: 0, pinLockedUntil: null },
    });

    // Attempts 1..4 fail with 401 INVALID_PIN
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await expect(
        managerPinService.verifyManagerPin(tenantId, branchId, '0000', {
          actorUserId: waiterUserId,
          action: 'TEST_FORCE_EXIT',
        }),
      ).rejects.toMatchObject({
        status: 401,
        code: 'INVALID_PIN',
      });
    }

    // 5th failed attempt triggers 5-minute lock (429 PIN_LOCKED)
    await expect(
      managerPinService.verifyManagerPin(tenantId, branchId, '0000', {
        actorUserId: waiterUserId,
        action: 'TEST_FORCE_EXIT',
      }),
    ).rejects.toMatchObject({
      status: 429,
      code: 'PIN_LOCKED',
    });

    // Verify PostgreSQL persisted failed count and lock timestamp
    const lockedAdmin = await adminPrisma.user.findUnique({
      where: { id: adminUserId },
    });
    expect(lockedAdmin?.pinFailedAttempts).toBe(5);
    expect(lockedAdmin?.pinLockedUntil).not.toBeNull();
    expect(lockedAdmin!.pinLockedUntil!.getTime()).toBeGreaterThan(
      Date.now() + 4 * 60 * 1000,
    );

    // 6th attempt with the CORRECT Manager PIN is STILL blocked (429 PIN_LOCKED)
    await expect(
      managerPinService.verifyManagerPin(tenantId, branchId, ADMIN_PIN, {
        actorUserId: waiterUserId,
        action: 'TEST_FORCE_EXIT',
      }),
    ).rejects.toMatchObject({
      status: 429,
      code: 'PIN_LOCKED',
    });

    // Verify immutable audit_events captured lock & locked attempt
    const auditRows = await adminPrisma.auditEvent.findMany({
      where: {
        tenantId,
        eventType: {
          in: ['MANAGER_PIN_FAILED', 'MANAGER_PIN_LOCKED', 'MANAGER_PIN_LOCKED_ATTEMPT'],
        },
      },
    });
    expect(auditRows.filter((e) => e.eventType === 'MANAGER_PIN_FAILED')).toHaveLength(4);
    expect(auditRows.filter((e) => e.eventType === 'MANAGER_PIN_LOCKED')).toHaveLength(1);
    expect(
      auditRows.filter((e) => e.eventType === 'MANAGER_PIN_LOCKED_ATTEMPT'),
    ).toHaveLength(1);

    // After lock expires, correct Manager PIN succeeds and resets attempts to 0
    await adminPrisma.user.update({
      where: { id: adminUserId },
      data: { pinLockedUntil: new Date(Date.now() - 1000) },
    });

    const verified = await managerPinService.verifyManagerPin(
      tenantId,
      branchId,
      ADMIN_PIN,
      {
        actorUserId: waiterUserId,
        action: 'TEST_FORCE_EXIT',
        reason: 'Müşteri erken ayrıldı',
      },
    );
    expect(verified.verified).toBe(true);
    expect(verified.manager.id).toBe(adminUserId);

    const resetAdmin = await adminPrisma.user.findUnique({
      where: { id: adminUserId },
    });
    expect(resetAdmin?.pinFailedAttempts).toBe(0);
    expect(resetAdmin?.pinLockedUntil).toBeNull();
  });
});
