-- 00-foundation initial schema, partial unique indexes, PostgreSQL RLS, and non-superuser role grants

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'WAITER', 'KITCHEN');
CREATE TYPE "BusinessDayStatus" AS ENUM ('OPEN', 'CLOSED');
CREATE TYPE "ZoneType" AS ENUM ('BEACH', 'CABANA', 'RESTAURANT', 'BAR');
CREATE TYPE "MinSpendMode" AS ENUM ('NONE', 'PER_TABLE', 'PER_PERSON');
CREATE TYPE "TableStatus" AS ENUM ('AVAILABLE', 'OCCUPIED', 'RESERVED');
CREATE TYPE "TableSessionStatus" AS ENUM ('OPEN', 'CLOSED');
CREATE TYPE "BillingStatus" AS ENUM ('UNPAID', 'PARTIALLY_PAID', 'PAID');
CREATE TYPE "AuditSeverity" AS ENUM ('INFO', 'WARN', 'HIGH');

-- CreateTable: tenants
CREATE TABLE "tenants" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(64) NOT NULL,
    "short_code" VARCHAR(16) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "brand_accent_hex" VARCHAR(7) NOT NULL DEFAULT '#0F4C81',
    "logo_url" TEXT,
    "kvkk_text" TEXT NOT NULL,
    "kvkk_version" VARCHAR(32) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable: branches
CREATE TABLE "branches" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "slug" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "business_day_start_hour" INTEGER NOT NULL DEFAULT 6,
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Europe/Istanbul',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable: users
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "full_name" VARCHAR(160) NOT NULL,
    "email" VARCHAR(160),
    "phone_e164" VARCHAR(20) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "pin_hash" TEXT,
    "pin_failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "pin_locked_until" TIMESTAMPTZ(6),
    "role" "UserRole" NOT NULL,
    "permissions" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable: business_days
CREATE TABLE "business_days" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "business_date" DATE NOT NULL,
    "opened_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(6),
    "status" "BusinessDayStatus" NOT NULL DEFAULT 'OPEN',

    CONSTRAINT "business_days_pkey" PRIMARY KEY ("id")
);

-- CreateTable: zones
CREATE TABLE "zones" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "zone_type" "ZoneType" NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "default_min_spend_mode" "MinSpendMode" NOT NULL DEFAULT 'NONE',
    "default_min_spend_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable: dining_tables
CREATE TABLE "dining_tables" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 2,
    "status" "TableStatus" NOT NULL DEFAULT 'AVAILABLE',
    "min_spend_mode_override" "MinSpendMode",
    "min_spend_amount_override" DECIMAL(12,2),
    "version" INTEGER NOT NULL DEFAULT 1,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "dining_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable: table_sessions
CREATE TABLE "table_sessions" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "business_day_id" UUID NOT NULL,
    "table_id" UUID NOT NULL,
    "status" "TableSessionStatus" NOT NULL DEFAULT 'OPEN',
    "billing_status" "BillingStatus" NOT NULL DEFAULT 'UNPAID',
    "billable_guest_count" INTEGER NOT NULL DEFAULT 0,
    "min_spend_mode_snapshot" "MinSpendMode" NOT NULL DEFAULT 'NONE',
    "min_spend_amount_snapshot" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "orders_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "paid_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "opened_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(6),

    CONSTRAINT "table_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable: audit_events (Append-Only)
CREATE TABLE "audit_events" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "severity" "AuditSeverity" NOT NULL DEFAULT 'INFO',
    "event_type" VARCHAR(80) NOT NULL,
    "entity_type" VARCHAR(80) NOT NULL,
    "entity_id" VARCHAR(80),
    "payload" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable: idempotency_records
CREATE TABLE "idempotency_records" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "idempotency_key" UUID NOT NULL,
    "endpoint" VARCHAR(200) NOT NULL,
    "response_status" INTEGER NOT NULL,
    "response_body" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "idempotency_records_pkey" PRIMARY KEY ("id")
);

-- Standard Unique & Query Indexes
CREATE UNIQUE INDEX "tenants_slug_key" ON "tenants"("slug");
CREATE UNIQUE INDEX "tenants_short_code_key" ON "tenants"("short_code");

CREATE UNIQUE INDEX "branches_tenant_id_slug_key" ON "branches"("tenant_id", "slug");
CREATE INDEX "branches_tenant_id_idx" ON "branches"("tenant_id");

CREATE INDEX "users_tenant_id_branch_id_idx" ON "users"("tenant_id", "branch_id");
CREATE INDEX "users_tenant_id_email_idx" ON "users"("tenant_id", "email");
CREATE INDEX "users_tenant_id_phone_e164_idx" ON "users"("tenant_id", "phone_e164");

CREATE INDEX "business_days_tenant_id_branch_id_business_date_idx" ON "business_days"("tenant_id", "branch_id", "business_date");

CREATE INDEX "zones_tenant_id_branch_id_sort_order_idx" ON "zones"("tenant_id", "branch_id", "sort_order");

CREATE INDEX "dining_tables_tenant_id_branch_id_zone_id_idx" ON "dining_tables"("tenant_id", "branch_id", "zone_id");
CREATE INDEX "dining_tables_tenant_id_branch_id_status_idx" ON "dining_tables"("tenant_id", "branch_id", "status");

CREATE INDEX "table_sessions_tenant_id_branch_id_business_day_id_status_idx" ON "table_sessions"("tenant_id", "branch_id", "business_day_id", "status");
CREATE INDEX "table_sessions_tenant_id_table_id_status_idx" ON "table_sessions"("tenant_id", "table_id", "status");

CREATE INDEX "audit_events_tenant_id_branch_id_created_at_idx" ON "audit_events"("tenant_id", "branch_id", "created_at" DESC);
CREATE INDEX "audit_events_tenant_id_event_type_created_at_idx" ON "audit_events"("tenant_id", "event_type", "created_at" DESC);

CREATE UNIQUE INDEX "idempotency_records_tenant_id_idempotency_key_key" ON "idempotency_records"("tenant_id", "idempotency_key");
CREATE INDEX "idempotency_records_expires_at_idx" ON "idempotency_records"("expires_at");

-- Critical Partial Unique Indexes (00-foundation & ARCHITECTURE.md)
-- 1. At most 1 OPEN business_day per branch
CREATE UNIQUE INDEX "uq_open_business_day_per_branch"
  ON "business_days" ("branch_id")
  WHERE "status" = 'OPEN';

-- 2. At most 1 OPEN table_session per dining table
CREATE UNIQUE INDEX "uq_active_session_per_table"
  ON "table_sessions" ("table_id")
  WHERE "status" = 'OPEN';

-- 3. Soft-delete-aware uniqueness for active dining table codes & staff credentials
CREATE UNIQUE INDEX "uq_active_table_code_per_branch"
  ON "dining_tables" ("tenant_id", "branch_id", "code")
  WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX "uq_active_user_email_per_tenant"
  ON "users" ("tenant_id", "email")
  WHERE "email" IS NOT NULL AND "deleted_at" IS NULL;

CREATE UNIQUE INDEX "uq_active_user_phone_per_tenant"
  ON "users" ("tenant_id", "phone_e164")
  WHERE "deleted_at" IS NULL;

-- Foreign Keys
ALTER TABLE "branches" ADD CONSTRAINT "branches_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "users" ADD CONSTRAINT "users_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "users" ADD CONSTRAINT "users_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "business_days" ADD CONSTRAINT "business_days_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "business_days" ADD CONSTRAINT "business_days_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "zones" ADD CONSTRAINT "zones_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "zones" ADD CONSTRAINT "zones_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "dining_tables" ADD CONSTRAINT "dining_tables_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dining_tables" ADD CONSTRAINT "dining_tables_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dining_tables" ADD CONSTRAINT "dining_tables_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "table_sessions" ADD CONSTRAINT "table_sessions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "table_sessions" ADD CONSTRAINT "table_sessions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "table_sessions" ADD CONSTRAINT "table_sessions_business_day_id_fkey" FOREIGN KEY ("business_day_id") REFERENCES "business_days"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "table_sessions" ADD CONSTRAINT "table_sessions_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "dining_tables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "idempotency_records" ADD CONSTRAINT "idempotency_records_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- =============================================================================
-- PostgreSQL Row-Level Security (RLS) on ALL tenant-scoped tables (Fail-Closed)
-- =============================================================================
DO $$
DECLARE
  tbl TEXT;
  tenant_tables TEXT[] := ARRAY[
    'branches',
    'users',
    'business_days',
    'zones',
    'dining_tables',
    'table_sessions',
    'audit_events',
    'idempotency_records'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_policy ON %I
        USING (
          NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid IS NOT NULL
          AND tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid
        )
        WITH CHECK (
          NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid IS NOT NULL
          AND tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid
        );',
      tbl
    );
  END LOOP;
END
$$;

-- =============================================================================
-- Append-Only Guarantee on audit_events (DB-level trigger blocks UPDATE/DELETE)
-- =============================================================================
CREATE OR REPLACE FUNCTION prevent_audit_events_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_events tablosu değiştirilemez (append-only)';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_events_append_only
  BEFORE UPDATE OR DELETE ON "audit_events"
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_events_mutation();

-- =============================================================================
-- Non-Superuser Application Role Grants (NOBYPASSRLS)
-- =============================================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'cesme_app') THEN
    CREATE ROLE "cesme_app" LOGIN PASSWORD 'cesme_app_dev_pass' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO "cesme_app";
GRANT SELECT ON TABLE "tenants" TO "cesme_app";
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  "branches",
  "users",
  "business_days",
  "zones",
  "dining_tables",
  "table_sessions",
  "idempotency_records"
TO "cesme_app";

-- audit_events is strictly append-only for runtime role
GRANT SELECT, INSERT ON TABLE "audit_events" TO "cesme_app";
REVOKE UPDATE, DELETE ON TABLE "audit_events" FROM "cesme_app";
