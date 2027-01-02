# Kodlama Sohbetleri İçin Hazır Açılış Promptları

Her yeni kodlama sohbetinde aşağıdaki ilgili promptu doğrudan kopyalayıp yapıştırabilirsin. Tüm dokümanlar bu reponun içinde olduğu için her yeni sohbet aynı kuralları otomatik okuyacaktır.

---

## Kodlama Sohbeti 1 — Temel Omurga (`00-foundation`) *(Tamamlandı)*

*(PR #2, #3 ve #4 ile `main` dalına birleştirildi.)*

---

## Kodlama Sohbeti 1.5 — Foundation UI Düzeltme (`fix/foundation-ui-polish`)

> `docs/DESIGN.md` v1.1 kurallarını mevcut `00-foundation` kabuğuna uygulamak için kısa ve odaklanmış bir sohbette bu promptu çalıştır:

```text
Mevcut 00-foundation arayüz kabuğunda yalnızca 4 görsel/UX düzeltmesini yapacağız (yeni iş modülü ekleme, backend API değiştirme).

Önce şu dosyaları oku ve her kuralına birebir uy:
1. AGENTS.md
2. docs/DESIGN.md

Yapılacak 4 kesin düzeltme:
1. **Geliştirici jargonunu ve teknik tabloyu kaldır (`apps/admin/src/app/(shell)/[section]/page.tsx` ve `apps/customer/src/components/customer-shell.tsx`):**
   - Admin yer tutucu sekme sayfasındaki "Aktif oturum ve servis durumu" tablosunu (`PostgreSQL aktif`, `Redis aktif`, `epoch ms`, `00-foundation`, `RLS` vb.) ve test amaçlı "Sistem özeti / Yönetici PIN doğrula" kutusunu kaldır. Yerine yalnızca sakin, işletme dilinde tek bir boş durum paneli koy (ör. başlık: `{meta.label}`, tek satır açıklama: `Bu bölüm sıradaki aşamada eklenecek.`).
   - Müşteri sayfasındaki (`customer-shell.tsx`) `İzole mekan kabuğu` başlık üstü hapını, `Mekan kodu` ve `Durum: Çevrimiçi` teknik satırlarını tamamen kaldır; yerine sade ve misafir dilinde temiz bir karşılama ekranı koy (üstte mekan adı `line-clamp-2` ile kırpılmadan + `TR / EN` düğmesi, ortada sade karşılama metni).
2. **Sessiz Sağlık & Noktalı Hap Yasağı (`packages/ui/src/components/status-badge.tsx` ve `packages/ui/src/components/app-shell.tsx`):**
   - `OperationsShell` üst barından normal/çevrimiçi durumda görünen `● Bağlantı aktif` öğesini tamamen kaldır (bağlantı yalnızca gerçekten koptuğunda `OfflineBanner` ile görünür).
   - `StatusBadge` bileşeninden `showDot` (yuvarlak noktalı hap) ve parlak renkli dış çerçeveleri (`border-[#BBF7D0]`, `border-[#BFDBFE]`, `border-[#FDE68A]`, `border-[#FECACA]`) kaldır; çerçevesiz, `4px` köşeli yumuşak düz zemin + tek `14px` Lucide çizgi ikonlu sade durum etiketi yap (`packages/ui` testlerini de buna göre güncelle).
3. **Üst Bar Tek Satır & Katı Boşluk Ritmi (`packages/ui/src/components/app-shell.tsx`):**
   - Sağ üstteki 2 satırlı `Deniz Kaya / Yönetici` metni ile ayrı `PIN değiştir` butonunu kaldırıp tek yatay hizalı, `36px` yüksekliğinde, `1px solid var(--border-hairline)` çerçeveli tek bir personel/PIN kontrolünde birleştir: `[KeyRound 16px] Deniz Kaya · Yönetici` (`gap-2` iç boşluk, tıklayınca hızlı PIN geçişi açılır).
   - Üst bar sağ tarafındaki öğeler arası boşluğu sabit `16px` (`gap-4`) yap; `docs/DESIGN.md` içindeki Katı Boşluk Ritmi Tablosu'na (ikon+metin `8px / gap-2`, üst bar & form `16px / gap-4`, bölümler `24px / gap-6`, sol menü satırları `4px / gap-1`, gruplar `24px / gap-6`) birebir uy.
4. **Sol Menü Mekan Adı Kırpılmaması (`packages/ui/src/components/app-shell.tsx`):**
   - Sol menü genişliğini `256px` yap.
   - Üst mekan başlığını sabit `h-14` + `truncate` yerine `min-h-14 py-3 px-4` ve `line-clamp-2 leading-[1.3]` yap (altında `mt-1` / `4px` boşlukla şube adı); işletme adı asla kelimenin ortasından `Restor...` diye kesilmesin.

İşi bitirmeden önce `pnpm typecheck`, `pnpm lint`, `pnpm test` ve `pnpm build` kontrollerini çalıştırıp yeşil olduğunu doğrula, ardından `fix/foundation-ui-polish` dalından Pull Request aç.
```

---

## Kodlama Sohbeti 2 — Modül 1: Giriş / Çıkış (`01-checkin-checkout`)

> Foundation UI Düzeltme PR'ı `main` dalına birleştirildikten sonra yeni bir sohbet açıp şu mesajı gönder:

```text
Temel omurga ve UI kabuğu hazır. Şimdi Modül 1: Giriş / Çıkış özelliğini uçtan uca inşa edeceğiz.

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
   - `docs/DESIGN.md` v1.1 kurallarına (3 renk kabuk, sıfır noktalı hap, sıfır başlık üstü hap, sıfır geliştirici jargonu, katı 8px/16px/24px boşluk ritmi, sessiz sağlık) harfiyen uyarak:
   - Müşteri PWA (`/m/[tenantSlug]`): 15 sn SMS OTP + KVKK kayıt, offline 30 sn yenilenen TOTP QR kartı (saat senkronlu) ve aktif durum görünümü
   - Personel/Garson ekranı: Tek Akıllı QR Tarayıcı (kamera + test için manuel QR girişi desteği), giriş bottom-sheet (masa seçimi + refakatçi sayacı + VIP/Kara Liste uyarısı), Manuel Misafir Girişi, Sıkı Hesap Kilidi ekranı, Yönetici PIN Zorla Çıkış modalı, Aktif Girişler listesi ve Giriş QR PDF indirme
4. Doğrulama: `docs/specs/01-checkin-checkout.md` Bölüm 7'deki tüm 6 test kategorisini (TOTP güvenlik/replay, eşzamanlı masa yarışı, Sıkı Hesap Kilidi, refakatçi düşümü, Yönetici PIN zorla çıkış, RLS izolasyonu) gerçek PostgreSQL üzerinde çalıştırıp hepsini yeşil geçir, ardından feature dalından Pull Request aç.
```
