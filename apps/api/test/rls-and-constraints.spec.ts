import { randomUUID } from 'node:crypto';
import { Prisma, PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../src/database/prisma.service';

describe('PostgreSQL RLS Isolation, Append-Only Audit, and Partial Unique Indexes', () => {
  let adminPrisma: PrismaClient;
  let appPrisma: PrismaService;

  const tenantAId = randomUUID();
  const tenantBId = randomUUID();
  const branchAId = randomUUID();
  const branchBId = randomUUID();
  const zoneAId = randomUUID();
  const zoneBId = randomUUID();
  const tableAId = randomUUID();
  const tableBId = randomUUID();
  const businessDayAId = randomUUID();
  const businessDayBId = randomUUID();
  const userAId = randomUUID();
  const userBId = randomUUID();

  beforeAll(async () => {
    const directUrl = process.env.DIRECT_DATABASE_URL;
    if (!directUrl) {
      throw new Error('DIRECT_DATABASE_URL is required for RLS setup/teardown');
    }

    adminPrisma = new PrismaClient({
      datasources: { db: { url: directUrl } },
    });
    await adminPrisma.$connect();

    appPrisma = new PrismaService();
    await appPrisma.onModuleInit();

    const suffix = tenantAId.slice(0, 8);
    const pwHash = await argon2.hash('TestPass123', { type: argon2.argon2id });

    await adminPrisma.tenant.createMany({
      data: [
        {
          id: tenantAId,
          slug: `rls-tenant-a-${suffix}`,
          shortCode: `RA${suffix.slice(0, 6).toUpperCase()}`,
          name: 'RLS Test Tenant A',
          kvkkText: 'KVKK A',
          kvkkVersion: 'v1',
        },
        {
          id: tenantBId,
          slug: `rls-tenant-b-${suffix}`,
          shortCode: `RB${suffix.slice(0, 6).toUpperCase()}`,
          name: 'RLS Test Tenant B',
          kvkkText: 'KVKK B',
          kvkkVersion: 'v1',
        },
      ],
    });

    await adminPrisma.branch.createMany({
      data: [
        {
          id: branchAId,
          tenantId: tenantAId,
          slug: 'ana-sube',
          name: 'Tenant A Şube',
        },
        {
          id: branchBId,
          tenantId: tenantBId,
          slug: 'ana-sube',
          name: 'Tenant B Şube',
        },
      ],
    });

    await adminPrisma.user.createMany({
      data: [
        {
          id: userAId,
          tenantId: tenantAId,
          branchId: branchAId,
          fullName: 'Tenant A Admin',
          email: `a-${suffix}@test.local`,
          phoneE164: '+905300000001',
          passwordHash: pwHash,
          role: 'ADMIN',
        },
        {
          id: userBId,
          tenantId: tenantBId,
          branchId: branchBId,
          fullName: 'Tenant B Admin',
          email: `b-${suffix}@test.local`,
          phoneE164: '+905300000002',
          passwordHash: pwHash,
          role: 'ADMIN',
        },
      ],
    });

    await adminPrisma.businessDay.createMany({
      data: [
        {
          id: businessDayAId,
          tenantId: tenantAId,
          branchId: branchAId,
          businessDate: new Date('2026-07-01T00:00:00.000Z'),
          status: 'OPEN',
        },
        {
          id: businessDayBId,
          tenantId: tenantBId,
          branchId: branchBId,
          businessDate: new Date('2026-07-01T00:00:00.000Z'),
          status: 'OPEN',
        },
      ],
    });

    await adminPrisma.zone.createMany({
      data: [
        {
          id: zoneAId,
          tenantId: tenantAId,
          branchId: branchAId,
          name: 'Plaj A',
          zoneType: 'BEACH',
        },
        {
          id: zoneBId,
          tenantId: tenantBId,
          branchId: branchBId,
          name: 'Plaj B',
          zoneType: 'BEACH',
        },
      ],
    });

    await adminPrisma.diningTable.createMany({
      data: [
        {
          id: tableAId,
          tenantId: tenantAId,
          branchId: branchAId,
          zoneId: zoneAId,
          code: 'P-01',
          name: 'Plaj A 01',
        },
        {
          id: tableBId,
          tenantId: tenantBId,
          branchId: branchBId,
          zoneId: zoneBId,
          code: 'P-01',
          name: 'Plaj B 01',
        },
      ],
    });
  });

  afterAll(async () => {
    // Clean up test fixtures as superuser (disabling append-only trigger only for test fixture cleanup if needed)
    await adminPrisma.tableSession.deleteMany({
      where: { tenantId: { in: [tenantAId, tenantBId] } },
    });
    await adminPrisma.idempotencyRecord.deleteMany({
      where: { tenantId: { in: [tenantAId, tenantBId] } },
    });
    await adminPrisma.$executeRaw`ALTER TABLE "audit_events" DISABLE TRIGGER trg_audit_events_append_only`;
    try {
      await adminPrisma.auditEvent.deleteMany({
        where: { tenantId: { in: [tenantAId, tenantBId] } },
      });
    } finally {
      await adminPrisma.$executeRaw`ALTER TABLE "audit_events" ENABLE TRIGGER trg_audit_events_append_only`;
    }
    await adminPrisma.diningTable.deleteMany({
      where: { tenantId: { in: [tenantAId, tenantBId] } },
    });
    await adminPrisma.zone.deleteMany({
      where: { tenantId: { in: [tenantAId, tenantBId] } },
    });
    await adminPrisma.businessDay.deleteMany({
      where: { tenantId: { in: [tenantAId, tenantBId] } },
    });
    await adminPrisma.user.deleteMany({
      where: { tenantId: { in: [tenantAId, tenantBId] } },
    });
    await adminPrisma.branch.deleteMany({
      where: { tenantId: { in: [tenantAId, tenantBId] } },
    });
    await adminPrisma.tenant.deleteMany({
      where: { id: { in: [tenantAId, tenantBId] } },
    });

    await appPrisma.onModuleDestroy();
    await adminPrisma.$disconnect();
  });

  it('connects runtime PrismaService as a non-superuser NOBYPASSRLS role', async () => {
    const rows = await appPrisma.$queryRaw<
      Array<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>
    >`
      SELECT current_user, r.rolsuper, r.rolbypassrls
      FROM pg_roles r
      WHERE r.rolname = current_user
    `;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.rolsuper).toBe(false);
    expect(rows[0]?.rolbypassrls).toBe(false);
  });

  it('fails closed when app.current_tenant_id is not set', async () => {
    const visibleBranches = await appPrisma.branch.findMany();
    const visibleUsers = await appPrisma.user.findMany();
    const visibleTables = await appPrisma.diningTable.findMany();

    expect(visibleBranches).toHaveLength(0);
    expect(visibleUsers).toHaveLength(0);
    expect(visibleTables).toHaveLength(0);

    await expect(
      appPrisma.zone.create({
        data: {
          tenantId: tenantAId,
          branchId: branchAId,
          name: 'Unauthorized Zone',
          zoneType: 'BAR',
        },
      }),
    ).rejects.toThrow(/row-level security/i);
  });

  it('isolates Tenant A reads and writes completely from Tenant B under RLS', async () => {
    await appPrisma.withTenantTransaction(tenantAId, async (tx) => {
      const branches = await tx.branch.findMany();
      const tables = await tx.diningTable.findMany();
      const users = await tx.user.findMany();

      expect(branches.every((b) => b.tenantId === tenantAId)).toBe(true);
      expect(branches.some((b) => b.id === branchBId)).toBe(false);

      expect(tables.every((t) => t.tenantId === tenantAId)).toBe(true);
      expect(tables.some((t) => t.id === tableBId)).toBe(false);

      expect(users.every((u) => u.tenantId === tenantAId)).toBe(true);
      expect(users.some((u) => u.id === userBId)).toBe(false);

      // Direct lookup by Tenant B's primary key returns null
      const leakedTable = await tx.diningTable.findUnique({
        where: { id: tableBId },
      });
      expect(leakedTable).toBeNull();

      // Update targeting Tenant B row by ID modifies 0 rows
      const updateResult = await tx.diningTable.updateMany({
        where: { id: tableBId },
        data: { name: 'HACKED' },
      });
      expect(updateResult.count).toBe(0);
    });

    // Cross-tenant INSERT is blocked by RLS WITH CHECK
    await expect(
      appPrisma.withTenantTransaction(tenantAId, (tx) =>
        tx.zone.create({
          data: {
            tenantId: tenantBId,
            branchId: branchBId,
            name: 'Cross-Tenant Injection',
            zoneType: 'BAR',
          },
        }),
      ),
    ).rejects.toThrow(/row-level security/i);

    // Confirm Tenant B table remained untouched
    await appPrisma.withTenantTransaction(tenantBId, async (tx) => {
      const tableB = await tx.diningTable.findUnique({ where: { id: tableBId } });
      expect(tableB?.name).toBe('Plaj B 01');
    });
  });

  it('enforces append-only immutability on audit_events', async () => {
    const event = await appPrisma.withTenantTransaction(tenantAId, (tx) =>
      tx.auditEvent.create({
        data: {
          tenantId: tenantAId,
          branchId: branchAId,
          actorUserId: userAId,
          severity: 'INFO',
          eventType: 'RLS_TEST_EVENT',
          entityType: 'DiningTable',
          entityId: tableAId,
          payload: { ok: true },
        },
      }),
    );

    await expect(
      appPrisma.withTenantTransaction(tenantAId, (tx) =>
        tx.auditEvent.update({
          where: { id: event.id },
          data: { eventType: 'TAMPERED' },
        }),
      ),
    ).rejects.toThrow();

    await expect(
      appPrisma.withTenantTransaction(tenantAId, (tx) =>
        tx.auditEvent.delete({
          where: { id: event.id },
        }),
      ),
    ).rejects.toThrow();
  });

  it('rejects parallel creation of two OPEN table_sessions on the same dining table via Partial Unique Index', async () => {
    const createOpenSession = () =>
      appPrisma.withTenantTransaction(tenantAId, (tx) =>
        tx.tableSession.create({
          data: {
            tenantId: tenantAId,
            branchId: branchAId,
            businessDayId: businessDayAId,
            tableId: tableAId,
            status: 'OPEN',
            billingStatus: 'UNPAID',
            minSpendModeSnapshot: 'NONE',
            minSpendAmountSnapshot: new Prisma.Decimal('0.00'),
          },
        }),
      );

    const results = await Promise.allSettled([
      createOpenSession(),
      createOpenSession(),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const error = (rejected[0] as PromiseRejectedResult).reason;
    const isUniqueViolation =
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') ||
      /uq_active_session_per_table|duplicate key|unique constraint/i.test(String(error));
    expect(isUniqueViolation).toBe(true);

    // Closing the active session allows opening a new OPEN session for the same table
    const firstSession = (fulfilled[0] as PromiseFulfilledResult<{ id: string }>).value;
    await appPrisma.withTenantTransaction(tenantAId, (tx) =>
      tx.tableSession.update({
        where: { id: firstSession.id },
        data: { status: 'CLOSED', closedAt: new Date() },
      }),
    );

    const secondSession = await createOpenSession();
    expect(secondSession.status).toBe('OPEN');
  });

  it('rejects a second OPEN business_day for the same branch via Partial Unique Index', async () => {
    await expect(
      appPrisma.withTenantTransaction(tenantAId, (tx) =>
        tx.businessDay.create({
          data: {
            tenantId: tenantAId,
            branchId: branchAId,
            businessDate: new Date('2026-07-02T00:00:00.000Z'),
            status: 'OPEN',
          },
        }),
      ),
    ).rejects.toThrow(/uq_open_business_day_per_branch|unique constraint|duplicate key/i);
  });
});
