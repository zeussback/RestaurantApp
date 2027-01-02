# Proje Mühendislik Anayasası (AGENTS.md)

Bu repo, Çeşme beach restoranları ve yüksek hacimli işletmeler için geliştirilen sıfır-kesinti hedefli Multi-Tenant SaaS operasyon platformudur.

## Kod Yazmadan Önce Zorunlu Okuma

1. `docs/ARCHITECTURE.md` — Sistem mimarisi, SQL standartları ve onaylanan tüm iş kuralları.
2. `docs/DESIGN.md` — 3 renkli minimalist tasarım sistemi (`Impeccable` / `Operate` modu, sıfır AI-slop).
3. İlgili görev için `docs/specs/<modul>.md`.

## Değiştirilemez Mühendislik Kuralları

- **Teknoloji Yığını:** TypeScript Monorepo (`pnpm` + Turborepo), Backend `NestJS` + `Prisma` + `PostgreSQL 16` + `Redis 7`, Frontend `Next.js` (App Router) + `Tailwind CSS` + `shadcn/ui (Radix)` + `Lucide Icons`.
- **Para & Miktar Hassasiyeti:** Asla `FLOAT` / `DOUBLE` kullanma. Para için `Decimal(12, 2)` (`NUMERIC(12,2)`), stok miktarı için `Decimal(14, 3)` kullan.
- **Multi-Tenant İzolasyon:** Her operasyonel tablo `tenant_id` ve `branch_id` taşır; tüm sorgular tenant kapsamlı çalışır ve PostgreSQL **Row-Level Security (RLS)** politikalarıyla korunur. Müşteri verisi işletmeye özeldir (izole).
- **Sert Silme Yasağı:** Masa, menü, personel, envanter ve müşteri kayıtlarında `deleted_at` (soft-delete) kullanılır; geçmiş kayıtlarla ilişkili satırlar asla `DELETE` edilmez.
- **Eşzamanlılık & Idempotency:** Kritik yazma uç noktaları `X-Idempotency-Key` zorunlu kılar; masa/oturum/ödeme güncellemelerinde `SELECT ... FOR UPDATE` + `version` iyimser kilidi uygulanır.
- **Güvenlik:** PIN'ler ve şifreler `argon2` ile hash'lenir (5 hatalı PIN denemesinde 5 dk kilit); müşteri TOTP gizli anahtarları `AES-256-GCM` ile şifreli saklanır; hassas aksiyonlar (zorla çıkış, iptal, ikram, manuel indirim) değiştirilemez `audit_events` tablosuna yazılır.
- **Tasarım Sistemi (`docs/DESIGN.md` v1.1):**
  - 3 renkli kabuk kuralı: `#FAFAF8` / `#FFFFFF` yüzey, `#18181B` mürekkep, `#0F4C81` tek ana vurgu. Yeşil/kehribar/kırmızı yalnızca gerçek durum sinyallerinde (çerçevesiz, noktasız, metin + `14px` çizgi ikonla).
  - **Sessizlik = Sağlıklı:** Normal/çevrimiçi durumda üst barda veya müşteri ekranında `● Bağlantı aktif` / `● Çevrimiçi` gösterme; yalnızca gerçek kesinti veya arızada uyarı göster.
  - **Sıfır AI-Slop:** Başında renkli nokta (`●`) olan çerçeveli hap (`showDot`), başlık üstü etiket/kicker hapı, gradyan, glow, renkli gölge, emoji ikon, tamamı büyük harfli üst etiket (`tracking-widest`), kart içinde kart, sol kalın şerit (`border-l-4`), gereksiz animasyon ve ünlem işareti kesin yasaktır.
  - **Sıfır Geliştirici Jargonu:** İşletme ve müşteri ekranlarında `PostgreSQL`, `Redis`, `epoch ms`, `RLS`, `00-foundation`, `İzole mekan kabuğu`, `API`, `UUID` gibi teknik ifadeler asla gösterilmez.
  - **Katı Boşluk Ritmi:** Üst bar & araç çubuğu öğeleri arası sabit `16px` (`gap-4`), ikon+metin arası sabit `8px` (`gap-2`), form/kart içi satırlar arası `16px` (`gap-4`), bölümler arası `24px` (`gap-6`). Üst bar personel kontrolü tek satır (`[KeyRound] Ad Soyad · Rol`). Sol menü `256px` ve mekan adı `line-clamp-2` ile sarar (mid-word `...` kırpma yasak).
  - Tipografi: `IBM Plex Sans` + sayı/fiyat/masa kodu/sayaçlarda `IBM Plex Mono` (`tabular-nums`). Mobil/POS dokunma alanları en az `48px`.
- **Tamamlanma Şartı:** Her görevde ilgili birim + gerçek PostgreSQL entegrasyon/eşzamanlılık testleri ve build kontrolleri çalıştırılıp yeşil geçmeden iş tamamlanmış sayılmaz.
- **Git Akışı:** Doğrudan `main` dalına push atma; görev bazlı feature dalı açıp Pull Request oluştur.
