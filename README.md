# Çeşme Beach & Restoran Operasyon Platformu

Yüksek hacimli plaj restoranları ve beach club'lar için sıfır-kesinti hedefli Multi-Tenant SaaS operasyon platformu (`00-foundation` temel omurgası).

## Monorepo Yapısı

- `apps/api` — NestJS API + WebSocket Gateway + Prisma (PostgreSQL 16) + Redis 7
- `apps/admin` — İşletme Paneli + Garson Mobil Kabuğu (Next.js App Router PWA, port `3001`)
- `apps/customer` — Müşteri Web App Kabuğu (`/m/[tenantSlug]`, Next.js App Router PWA, port `3002`)
- `packages/shared` — Ortak TypeScript tipleri, Zod şemaları, hata kodları, kuruş bazlı para yardımcıları, RFC 6238 TOTP / AES-256-GCM ve WCAG kontrast doğrulama
- `packages/ui` — `docs/DESIGN.md` 3 renkli minimalist tasarım sistemi token'ları ve Radix tabanlı bileşenler
- `docker/docker-compose.yml` — Yerel geliştirme ve test için PostgreSQL 16 (`cesme_admin` + `cesme_app` `NOBYPASSRLS`) + Redis 7

## Hızlı Başlangıç (Tek Komutla Yerel Kurulum)

```bash
pnpm install
pnpm setup:local
pnpm dev
```

`pnpm setup:local` komutu eksikse `.env` dosyasını oluşturur, Docker Compose ile PostgreSQL 16 + Redis 7 konteynerlerini başlatıp hazır olmasını bekler, ardından `pnpm db:generate`, `pnpm db:migrate` ve `pnpm db:seed` adımlarını sırayla çalıştırır.

Geliştirme adresleri:
- İşletme & Garson Paneli: `http://localhost:3001/login`
- Müşteri Kabuğu: `http://localhost:3002/m/cesme-pilot`
- API Sağlık Kontrolü: `http://localhost:3000/api/v1/health`

## Pilot Geliştirme Hesapları (`cesme-pilot` / `CSME`)

| Rol | Ad Soyad | E-posta | Şifre | PIN | Ek Yetkiler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ADMIN` | Deniz Kaya | `admin@cesme-pilot.local` | `PilotAdmin2026` | `1453` | Tüm yetkiler |
| `WAITER` | Ege Yılmaz | `garson@cesme-pilot.local` | `PilotWaiter2026` | `2580` | `canDoorCheckout` |
| `KITCHEN` | Mert Demir | `mutfak@cesme-pilot.local` | `PilotKitchen2026` | `3690` | — |

## Doğrulama Komutları

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```