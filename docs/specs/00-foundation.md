# Temel Omurga Şartnamesi (`00-foundation`)

> Bu şartname **Kodlama Sohbeti 1**'in tek ve kesin kapsamını tanımlar. Bu aşamada Giriş/Çıkış veya diğer modüllerin iş mantığı yazılmaz; yalnızca tüm modüllerin üzerine güvenle oturacağı monorepo, veritabanı çekirdeği, güvenlik/RLS, Auth/PIN ve `docs/DESIGN.md` UI kütüphanesi kurulur.

---

## 1. Monorepo Klasör Yapısı (`pnpm` + Turborepo)

```text
apps/
  api/          # NestJS API + WebSocket Gateway + Prisma (PostgreSQL 16) + Redis 7
  admin/        # İşletme Paneli + Garson Mobil + Mutfak KDS + Adisyon (Next.js App Router PWA)
  customer/     # Müşteri Web App (Next.js App Router PWA — /m/[tenantSlug])
packages/
  shared/       # Ortak TypeScript tipleri, Zod şemaları, hata kodları, TOTP ve para yardımcıları
  ui/           # docs/DESIGN.md token'ları ve shadcn/ui (Radix) tabanlı minimalist bileşenler
docker/
  docker-compose.yml  # Yerel geliştirme ve test için PostgreSQL 16 + Redis 7
```

---

## 2. Çekirdek PostgreSQL / Prisma Şeması

Tüm tablolarda `TIMESTAMPTZ`, parasal alanlarda `NUMERIC(12,2)` ve tenant kapsamlı tablolarda `tenant_id` zorunludur:

1. **`tenants`**: `id`, `slug` (UNIQUE), `short_code` (UNIQUE, ör. `MOMO`), `name`, `brand_accent_hex`, `logo_url`, `kvkk_text`, `kvkk_version`, `is_active`, `created_at`, `updated_at`.
2. **`branches`**: `id`, `tenant_id`, `slug`, `name`, `business_day_start_hour` (default `6`), `timezone` (default `'Europe/Istanbul'`), `is_active`, `created_at`, `updated_at`.
3. **`users`**: `id`, `tenant_id`, `branch_id`, `full_name`, `email` (nullable), `phone_e164`, `password_hash` (`argon2`), `pin_hash` (`argon2`), `pin_failed_attempts` (`INT` default `0`), `pin_locked_until` (`TIMESTAMPTZ`), `role` (`ADMIN | WAITER | KITCHEN`), `permissions` (`JSONB`: `{ canDoorCheckout, canCashier, canInventory }`), `is_active`, `deleted_at`, `created_at`, `updated_at`.
4. **`business_days`**: `id`, `tenant_id`, `branch_id`, `business_date`, `opened_at`, `closed_at`, `status` (`OPEN | CLOSED`).
   - **Partial Unique Index:** `UNIQUE (branch_id) WHERE status = 'OPEN'` (şube başına en fazla 1 açık işletme günü).
5. **`zones`**: `id`, `tenant_id`, `branch_id`, `name`, `zone_type` (`BEACH | CABANA | RESTAURANT | BAR`), `sort_order`, `default_min_spend_mode` (`NONE | PER_TABLE | PER_PERSON`), `default_min_spend_amount` (`Decimal(12,2)` default `0`), `deleted_at`, `created_at`, `updated_at`.
6. **`dining_tables`**: `id`, `tenant_id`, `branch_id`, `zone_id`, `code`, `name`, `capacity`, `status` (`AVAILABLE | OCCUPIED | RESERVED`), `min_spend_mode_override` (nullable), `min_spend_amount_override` (`Decimal(12,2)` nullable), `version` (`INT` default `1`), `deleted_at`, `created_at`, `updated_at`.
7. **`table_sessions`**: `id`, `tenant_id`, `branch_id`, `business_day_id`, `table_id`, `status` (`OPEN | CLOSED`), `billing_status` (`UNPAID | PARTIALLY_PAID | PAID`), `billable_guest_count` (`INT` default `0`), `min_spend_mode_snapshot`, `min_spend_amount_snapshot` (`Decimal(12,2)` default `0`), `orders_total` (`Decimal(12,2)` default `0`), `paid_total` (`Decimal(12,2)` default `0`), `version` (`INT` default `1`), `opened_at`, `closed_at`.
   - **Partial Unique Index:** `UNIQUE (table_id) WHERE status = 'OPEN'` (aynı masada aynı anda 2 açık oturum engellenir).
8. **`audit_events`** (Append-Only): `id`, `tenant_id`, `branch_id`, `actor_user_id`, `severity` (`INFO | WARN | HIGH`), `event_type`, `entity_type`, `entity_id`, `payload` (`JSONB`), `created_at`.
9. **`idempotency_records`**: `id`, `tenant_id`, `idempotency_key` (`UUID`), `endpoint`, `response_status`, `response_body` (`JSONB`), `created_at`, `expires_at` — `UNIQUE (tenant_id, idempotency_key)`.

### PostgreSQL Row-Level Security (RLS)
- Tüm tenant-scoped tablolarda `ENABLE ROW LEVEL SECURITY` ve `FORCE ROW LEVEL SECURITY` etkinleştirilir (testler uygulama rolü ile non-superuser kullanıcı üzerinden doğrulanır).
- Prisma için `withTenantTransaction(tenantId, fn)` yardımcı servisi her transaction başında `SELECT set_config('app.current_tenant_id', $1, true)` çalıştırır.

### Pilot Seed Verisi (`pnpm db:seed`)
- Örnek Çeşme pilot işletmesi: `slug: "cesme-pilot"`, `short_code: "CSME"`, varsayılan şube `"Ana Şube"`, açık `business_day`.
- 3 bölge (`Plaj / Şezlong`, `Loca`, `Restoran`) ve 12 örnek masa (`P-01..P-06`, `L-01..L-02`, `R-01..R-04`).
- 3 test personeli (`Yönetici`, `Garson` + kapı yetkili, `Mutfak`) ve dokümante edilmiş geliştirme PIN'leri.

---

## 3. Çekirdek Backend Altyapısı (`apps/api`)

- **Auth & Oturum:** `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`.
- **Ortak Cihaz Hızlı PIN Geçişi:** `POST /api/v1/auth/pin-switch` (aktif cihaz oturumunda 1 saniyede personel değiştirme).
- **Yönetici PIN Doğrulama Servisi:** Kritik aksiyonlar için yeniden kullanılabilir `verifyManagerPin(tenantId, branchId, pin)` — `argon2` doğrulaması + 5 hatalı denemede 5 dakika hesap kilidi + `audit_events` kaydı.
- **Guard'lar:** `JwtAuthGuard`, `TenantContextGuard`, `RolesGuard` (`ADMIN`, `WAITER`, `KITCHEN`), `PermissionsGuard` (`canDoorCheckout`, `canCashier`, `canInventory`).
- **Idempotency Interceptor:** `X-Idempotency-Key` başlığı ile tekrar gönderim koruması (Redis kilit + PostgreSQL kalıcılık).
- **Sistem Uçları:** `GET /api/v1/health` (PostgreSQL + Redis kontrolü) ve `GET /api/v1/system/time` (`{ server_epoch_ms }`).

---

## 4. Tasarım Sistemi & UI Kabuğu (`packages/ui`, `apps/admin`, `apps/customer`)

`docs/DESIGN.md` birebir uygulanır:
- CSS değişkenleri (`#FAFAF8`, `#FFFFFF`, `#F2F1ED`, `#E4E2DA`, `#18181B`, `#0F4C81` ve semantik sinyaller) + `IBM Plex Sans` & `IBM Plex Mono` (`tabular-nums`) font kurulumu.
- Ortak bileşenler: `Button` (Primary/Secondary/Ghost/Danger), `Input`, `StatusBadge`, `Drawer`, `Dialog`, `PinPadModal`, `Skeleton`, `OfflineBanner`.
- `apps/admin`: Personel giriş ekranı + Masaüstü 3 gruplu sade sol menü (`Canlı Operasyon`, `Katalog & Stok`, `Yönetim`) + Mobil Garson 4 sekmeli alt çubuğu (`QR Tara`, `Masalar`, `Siparişler`, `Çağrılar`) + üst bar hızlı PIN değiştirme.
- `apps/customer`: `/m/[tenantSlug]` sade mobil kabuk iskeleti.

---

## 5. Kabul Kriterleri ve Otomatik Doğrulama

1. `docker compose -f docker/docker-compose.yml up -d` + `pnpm db:migrate` + `pnpm db:seed` sıfır hatayla çalışır.
2. **Gerçek PostgreSQL RLS Testi:** Tenant A bağlamıyla Tenant B satırlarına okuma/yazma kesinlikle engellenir.
3. **Partial Unique Index Testi:** Aynı `table_id` için paralel 2 `OPEN` `table_sessions` oluşturma girişiminde ikincisi veritabanı seviyesinde reddedilir.
4. **PIN Brute-Force Testi:** 5 hatalı PIN denemesinden sonra 6. deneme doğru PIN ile bile `429/403` kilidine takılır.
5. **Idempotency Testi:** Aynı `X-Idempotency-Key` ile gelen paralel istek tek kez işlenir.
6. Tüm monorepo `pnpm typecheck`, `pnpm lint`, `pnpm test` ve `pnpm build` adımları yeşil geçer.
