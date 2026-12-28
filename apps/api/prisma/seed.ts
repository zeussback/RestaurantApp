import { Prisma, PrismaClient, UserRole, ZoneType, MinSpendMode, TableStatus } from '@prisma/client';
import * as argon2 from 'argon2';

const adminDbUrl = process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
const prisma = new PrismaClient({
  datasources: {
    db: { url: adminDbUrl },
  },
});

/**
 * Pilot development credentials (documented for local dev & QA only):
 * Tenant slug: cesme-pilot (short_code: CSME)
 * - ADMIN   : admin@cesme-pilot.local  | Password: PilotAdmin2026   | PIN: 1453
 * - WAITER  : garson@cesme-pilot.local | Password: PilotWaiter2026  | PIN: 2580 (canDoorCheckout: true)
 * - KITCHEN : mutfak@cesme-pilot.local | Password: PilotKitchen2026 | PIN: 3690
 */
const PILOT_KVKK_TEXT =
  '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında ad, soyad ve telefon bilgileriniz yalnızca işletme içi giriş-çıkış, masa adisyonu ve servis iletişimi amaçlarıyla bu işletme tarafından izole biçimde işlenir.';

function getIstanbulBusinessDate(startHour: number): Date {
  const now = new Date();
  const istanbulParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const year = Number(istanbulParts.find((p) => p.type === 'year')?.value ?? '2026');
  const month = Number(istanbulParts.find((p) => p.type === 'month')?.value ?? '1');
  const day = Number(istanbulParts.find((p) => p.type === 'day')?.value ?? '1');
  const hour = Number(istanbulParts.find((p) => p.type === 'hour')?.value ?? '12');

  const date = new Date(Date.UTC(year, month - 1, day));
  if (hour < startHour) {
    date.setUTCDate(date.getUTCDate() - 1);
  }
  return date;
}

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'cesme-pilot' },
    update: {
      name: 'Çeşme Pilot Beach & Restoran',
      brandAccentHex: '#0F4C81',
      kvkkText: PILOT_KVKK_TEXT,
      kvkkVersion: 'v1.0',
      isActive: true,
    },
    create: {
      slug: 'cesme-pilot',
      shortCode: 'CSME',
      name: 'Çeşme Pilot Beach & Restoran',
      brandAccentHex: '#0F4C81',
      logoUrl: null,
      kvkkText: PILOT_KVKK_TEXT,
      kvkkVersion: 'v1.0',
      isActive: true,
    },
  });

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenant.id}, true)`;

    const branch = await tx.branch.upsert({
      where: {
        tenantId_slug: {
          tenantId: tenant.id,
          slug: 'ana-sube',
        },
      },
      update: {
        name: 'Ana Şube',
        businessDayStartHour: 6,
        timezone: 'Europe/Istanbul',
        isActive: true,
      },
      create: {
        tenantId: tenant.id,
        slug: 'ana-sube',
        name: 'Ana Şube',
        businessDayStartHour: 6,
        timezone: 'Europe/Istanbul',
        isActive: true,
      },
    });

    const existingOpenDay = await tx.businessDay.findFirst({
      where: {
        tenantId: tenant.id,
        branchId: branch.id,
        status: 'OPEN',
      },
    });

    if (!existingOpenDay) {
      await tx.businessDay.create({
        data: {
          tenantId: tenant.id,
          branchId: branch.id,
          businessDate: getIstanbulBusinessDate(branch.businessDayStartHour),
          status: 'OPEN',
        },
      });
    }

    const zoneSpecs: Array<{
      name: string;
      zoneType: ZoneType;
      sortOrder: number;
      defaultMinSpendMode: MinSpendMode;
      defaultMinSpendAmount: string;
      tables: Array<{ code: string; name: string; capacity: number }>;
    }> = [
      {
        name: 'Plaj / Şezlong',
        zoneType: ZoneType.BEACH,
        sortOrder: 1,
        defaultMinSpendMode: MinSpendMode.PER_PERSON,
        defaultMinSpendAmount: '1500.00',
        tables: [
          { code: 'P-01', name: 'Plaj 01', capacity: 2 },
          { code: 'P-02', name: 'Plaj 02', capacity: 2 },
          { code: 'P-03', name: 'Plaj 03', capacity: 2 },
          { code: 'P-04', name: 'Plaj 04', capacity: 2 },
          { code: 'P-05', name: 'Plaj 05', capacity: 2 },
          { code: 'P-06', name: 'Plaj 06', capacity: 2 },
        ],
      },
      {
        name: 'Loca',
        zoneType: ZoneType.CABANA,
        sortOrder: 2,
        defaultMinSpendMode: MinSpendMode.PER_TABLE,
        defaultMinSpendAmount: '15000.00',
        tables: [
          { code: 'L-01', name: 'Loca 01', capacity: 8 },
          { code: 'L-02', name: 'Loca 02', capacity: 8 },
        ],
      },
      {
        name: 'Restoran',
        zoneType: ZoneType.RESTAURANT,
        sortOrder: 3,
        defaultMinSpendMode: MinSpendMode.NONE,
        defaultMinSpendAmount: '0.00',
        tables: [
          { code: 'R-01', name: 'Restoran 01', capacity: 4 },
          { code: 'R-02', name: 'Restoran 02', capacity: 4 },
          { code: 'R-03', name: 'Restoran 03', capacity: 4 },
          { code: 'R-04', name: 'Restoran 04', capacity: 4 },
        ],
      },
    ];

    for (const spec of zoneSpecs) {
      let zone = await tx.zone.findFirst({
        where: {
          tenantId: tenant.id,
          branchId: branch.id,
          name: spec.name,
          deletedAt: null,
        },
      });

      if (!zone) {
        zone = await tx.zone.create({
          data: {
            tenantId: tenant.id,
            branchId: branch.id,
            name: spec.name,
            zoneType: spec.zoneType,
            sortOrder: spec.sortOrder,
            defaultMinSpendMode: spec.defaultMinSpendMode,
            defaultMinSpendAmount: new Prisma.Decimal(spec.defaultMinSpendAmount),
          },
        });
      }

      for (const tableSpec of spec.tables) {
        const existingTable = await tx.diningTable.findFirst({
          where: {
            tenantId: tenant.id,
            branchId: branch.id,
            code: tableSpec.code,
            deletedAt: null,
          },
        });

        if (!existingTable) {
          await tx.diningTable.create({
            data: {
              tenantId: tenant.id,
              branchId: branch.id,
              zoneId: zone.id,
              code: tableSpec.code,
              name: tableSpec.name,
              capacity: tableSpec.capacity,
              status: TableStatus.AVAILABLE,
            },
          });
        }
      }
    }

    const staffSpecs: Array<{
      fullName: string;
      email: string;
      phoneE164: string;
      password: string;
      pin: string;
      role: UserRole;
      permissions: {
        canDoorCheckout: boolean;
        canCashier: boolean;
        canInventory: boolean;
      };
    }> = [
      {
        fullName: 'Deniz Kaya',
        email: 'admin@cesme-pilot.local',
        phoneE164: '+905321000001',
        password: 'PilotAdmin2026',
        pin: '1453',
        role: UserRole.ADMIN,
        permissions: {
          canDoorCheckout: true,
          canCashier: true,
          canInventory: true,
        },
      },
      {
        fullName: 'Ege Yılmaz',
        email: 'garson@cesme-pilot.local',
        phoneE164: '+905321000002',
        password: 'PilotWaiter2026',
        pin: '2580',
        role: UserRole.WAITER,
        permissions: {
          canDoorCheckout: true,
          canCashier: false,
          canInventory: false,
        },
      },
      {
        fullName: 'Mert Demir',
        email: 'mutfak@cesme-pilot.local',
        phoneE164: '+905321000003',
        password: 'PilotKitchen2026',
        pin: '3690',
        role: UserRole.KITCHEN,
        permissions: {
          canDoorCheckout: false,
          canCashier: false,
          canInventory: false,
        },
      },
    ];

    for (const staff of staffSpecs) {
      const existingUser = await tx.user.findFirst({
        where: {
          tenantId: tenant.id,
          email: staff.email,
          deletedAt: null,
        },
      });

      const passwordHash = await argon2.hash(staff.password, { type: argon2.argon2id });
      const pinHash = await argon2.hash(staff.pin, { type: argon2.argon2id });

      if (!existingUser) {
        await tx.user.create({
          data: {
            tenantId: tenant.id,
            branchId: branch.id,
            fullName: staff.fullName,
            email: staff.email,
            phoneE164: staff.phoneE164,
            passwordHash,
            pinHash,
            role: staff.role,
            permissions: staff.permissions,
            isActive: true,
          },
        });
      } else {
        await tx.user.update({
          where: { id: existingUser.id },
          data: {
            fullName: staff.fullName,
            role: staff.role,
            permissions: staff.permissions,
            pinFailedAttempts: 0,
            pinLockedUntil: null,
            isActive: true,
          },
        });
      }
    }

    await tx.auditEvent.create({
      data: {
        tenantId: tenant.id,
        branchId: branch.id,
        severity: 'INFO',
        eventType: 'SYSTEM_SEED_APPLIED',
        entityType: 'Tenant',
        entityId: tenant.id,
        payload: {
          slug: tenant.slug,
          shortCode: tenant.shortCode,
          zonesCount: 3,
          tablesCount: 12,
          staffCount: 3,
        },
      },
    });
  });

  console.log('Çeşme pilot seed tamamlandı: slug="cesme-pilot", short_code="CSME", 3 bölge, 12 masa, 3 personel.');
}

main()
  .catch((error) => {
    console.error('Seed hatası:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
