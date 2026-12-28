# Kodlama Sohbetleri İçin Hazır Açılış Promptları

Her yeni kodlama sohbetinde aşağıdaki ilgili promptu doğrudan kopyalayıp yapıştırabilirsin. Tüm dokümanlar bu reponun içinde olduğu için her yeni sohbet aynı kuralları otomatik okuyacaktır.

---

## Kodlama Sohbeti 1 — Temel Omurga (`00-foundation`)

```text
Bu proje için temel mühendislik omurgasını (00-foundation) kuracağız.

Önce şu dosyaları oku ve kurallarına harfiyen uy:
1. AGENTS.md
2. docs/ARCHITECTURE.md
3. docs/DESIGN.md
4. docs/specs/00-foundation.md

Kapsamın YALNIZCA `docs/specs/00-foundation.md` içindeki maddelerdir (Giriş/Çıkış veya diğer modüllerin iş mantığını bu sohbette yazma):
- pnpm + Turborepo monorepo (`apps/api`, `apps/admin`, `apps/customer`, `packages/shared`, `packages/ui`)
- Docker Compose (PostgreSQL 16 + Redis 7)
- Çekirdek Prisma şeması + PostgreSQL RLS + Partial Unique Index'ler + örnek Çeşme pilot seed verisi
- NestJS Auth (JWT), Rol/Yetki Guard'ları, hızlı PIN geçişi ve Yönetici PIN doğrulama servisi (5 hatalı denemede kilit)
- `X-Idempotency-Key` altyapısı ve `/api/v1/health`, `/api/v1/system/time` uçları
- `packages/ui` içinde `docs/DESIGN.md`'deki 3 renkli minimalist token'lar, `IBM Plex Sans`/`IBM Plex Mono` fontları ve temel bileşenler (Button, Input, StatusBadge, Drawer, Dialog, PinPadModal, Masaüstü 3 gruplu sidebar + Garson 4 sekmeli mobil kabuk)

İşi bitirmeden önce tüm otomatik testleri (özellikle PostgreSQL RLS izolasyonu, PIN brute-force kilidi ve partial unique index testlerini) ve build kontrollerini çalıştırıp yeşil olduğunu doğrula, ardından feature dalından Pull Request aç.
```

---

## Kodlama Sohbeti 2 — Modül 1: Giriş / Çıkış (`01-checkin-checkout`)

> Kodlama Sohbeti 1'in Pull Request'i `main` dalına birleştirildikten sonra yeni bir sohbet açıp şu mesajı gönder:

```text
Temel omurga hazır. Şimdi Modül 1: Giriş / Çıkış özelliğini uçtan uca inşa edeceğiz.

Önce şu dosyaları oku ve her kuralına birebir uy:
1. AGENTS.md
2. docs/ARCHITECTURE.md
3. docs/DESIGN.md
4. docs/specs/01-checkin-checkout.md

Yapılacaklar (yalnızca Modül 1 kapsamı):
1. Prisma şemasına `customers` ve `customer_visits` tablolarını, RLS politikalarını ve `uq_active_customer_visit` partial unique index'ini ekle + migration çalıştır.
2. Backend (`apps/api`):
   - SMS OTP servisi (sağlayıcı arayüzlü + dev/test için mock adapter + Redis rate limit)
   - Offline RFC 6238 TOTP QR üretim/doğrulama (`t-1, t, t+1` pencere + Redis replay koruması + AES-256-GCM secret saklama)
   - Tüm public müşteri uçları ve personel uçları (`scan-resolve`, `check-in`, `manual-guest`, `check-out`, `force-checkout`, `active`, `entrance-qr.pdf`)
   - Sıkı Hesap Kilidi (`UNPAID_BALANCE_LOCK`), karma grup + refakatçi düşümü ve Yönetici PIN gerekçeli zorla çıkış + `audit_events` + WebSocket olayları
3. Frontend (`apps/customer` & `apps/admin`):
   - `docs/DESIGN.md`'deki 3 renkli minimalist ve sıfır AI-slop kurallarıyla:
   - Müşteri PWA (`/m/[tenantSlug]`): 15 sn SMS OTP + KVKK kayıt, offline 30 sn yenilenen TOTP QR kartı (saat senkronlu) ve aktif durum görünümü
   - Personel/Garson ekranı: Tek Akıllı QR Tarayıcı (kamera + test için manuel QR girişi desteği), giriş bottom-sheet (masa seçimi + refakatçi sayacı + VIP/Kara Liste uyarısı), Manuel Misafir Girişi, Sıkı Hesap Kilidi ekranı, Yönetici PIN Zorla Çıkış modalı, Aktif Girişler listesi ve Giriş QR PDF indirme
4. Doğrulama: `docs/specs/01-checkin-checkout.md` Bölüm 7'deki tüm 6 test kategorisini (TOTP güvenlik/replay, eşzamanlı masa yarışı, Sıkı Hesap Kilidi, refakatçi düşümü, Yönetici PIN zorla çıkış, RLS izolasyonu) gerçek PostgreSQL üzerinde çalıştırıp hepsini yeşil geçir, ardından feature dalından Pull Request aç.
```
