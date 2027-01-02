---
name: Çeşme Beach & Restoran Operasyon Platformu
description: Güneşli plaj servisi ve yoğun restoran operasyonu için 3 renk disiplinli, sıfır kalabalıklı ve hatasız arayüz tasarım sistemi.
colors:
  surface-ground: "#FAFAF8"
  surface-card: "#FFFFFF"
  surface-subtle: "#F2F1ED"
  border-hairline: "#E4E2DA"
  border-strong: "#C9C6BC"
  ink-primary: "#18181B"
  ink-secondary: "#52525B"
  ink-muted: "#71717A"
  accent-aegean: "#0F4C81"
  accent-aegean-hover: "#0A365C"
  accent-aegean-tint: "#EFF6FF"
  signal-ok: "#15803D"
  signal-ok-tint: "#F0FDF4"
  signal-warn: "#92400E"
  signal-warn-tint: "#FFFBEB"
  signal-block: "#B91C1C"
  signal-block-tint: "#FEF2F2"
  kds-ground: "#141416"
  kds-surface: "#1E1E22"
  kds-ink: "#F4F4F5"
typography:
  page-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  section-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0em"
  caption:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"
  figure-mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0em"
    fontFeature: "tnum"
rounded:
  control: "6px"
  card: "10px"
  sheet: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent-aegean}"
    textColor: "{colors.surface-card}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-aegean-hover}"
    textColor: "{colors.surface-card}"
  button-secondary:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 20px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink-primary}"
  button-danger:
    backgroundColor: "{colors.signal-block}"
    textColor: "{colors.surface-card}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 20px"
    height: "44px"
  input-field:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "44px"
  surface-panel:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "20px"
---

# Design System: Çeşme Beach & Restoran Operasyon Platformu

<!-- Normative design system built with Impeccable (Operate + Distill + Craft-Floor). v1.1: Hardened spacing rhythm, silent-healthy rule, no dot-pills, no dev jargon, and 2-line sidebar venue wrapping. -->

## Overview

**Creative North Star: "Sakin Liman Defteri"**

Bu platform bir vitrin veya pazarlama sitesi değil; Çeşme'nin 40°C öğle güneşinde 150 masalı bir beach club'ı ve gece yarısına uzanan restoran servisini tek bir hata olmadan yöneten bir **Operate (Operasyon)** aracıdır. Arayüzün en büyük başarısı, kullanıcının dikkatini kendi süsüne çekmemesi ve görevle kullanıcı arasındaki tüm engelleri yok etmesidir. Bir garson güneş altında tek elle 1 saniyede QR okutabilmeli, kasa personeli tereddüt etmeden borç kilidini okuyabilmeli, işletme sahibi aradığı her ayarı ilk bakışta bulabilmelidir.

Görsel dilimiz bilinçli olarak **3 renkli, minimalist ve düz (flat)** bir disipline dayanır: sıcak kireçtaşı kağıt zemini, keskin kömür mürekkebi ve tek bir derin Ege laciverti ana vurgu. AI-slop alışkanlıklarının tamamı — mor/mavi gradyanlar, parlayan neon gölgeler, başında yuvarlak nokta olan renkli çerçeveli haplar (`● Çevrimiçi`, `● İzole mekan kabuğu`), başlık üstü etiket hapları, emoji ikonlar, cam/blur süsleri, kart içinde kartlar ve geliştirici jargonu — kesin olarak yasaktır.

**Key Characteristics:**
- **Görev Önceliği:** Her ekranda tek bir belirgin birincil aksiyon vardır; ikincil aksiyonlar sakin nötr yüzeyde kalır.
- **Sessizlik = Sağlıklı:** Sistem normalken "Bağlantı aktif / Çevrimiçi" gibi sürekli yeşil nokta veya rozet gösterilmez; yalnızca gerçek bir kopma, kilit veya uyarı olduğunda görünür.
- **Güneş Işığı Okunabilirliği:** Birincil metin kontrastı `16:1`, ana buton kontrastı `8.8:1` üzerindedir (WCAG AAA hedefi).
- **Kazanılmış Tanıdıklık:** İcat edilmiş garip kontroller yerine standart web bileşenleri (`Tailwind CSS` + `shadcn/ui Radix` + `Lucide Icons`).
- **İmza Detay (Signature Move):** Tüm canlı sayılar, fiyatlar, masa numaraları ve QR sayaçları `IBM Plex Mono` + `tabular-nums` hizalamasıyla milimetrik kolon disipliniyle akar.

---

## Colors

Arayüz kabuğu (chrome) katı bir **3 Renk Sistemi** ile çalışır; renk dekorasyon için değil, yalnızca hiyerarşi ve hayati operasyon sinyali için kullanılır.

### Neutral (Renk 1 & Renk 2 — Yüzey ve Mürekkep)
- **Kireçtaşı Zemini** (`#FAFAF8`): Sayfa arka planı; saf beyazın güneş altında yarattığı sert parlamayı hafifçe yumuşatır.
- **Saf Yüzey** (`#FFFFFF`): Ana çalışma panelleri, veri tabloları, form alanları ve kartlar.
- **Taş İkincil Yüzey** (`#F2F1ED`): Sol navigasyon rayı, tablo başlıkları, seçili olmayan sekmeler ve hover zeminleri.
- **İnce Çizgi** (`#E4E2DA`) & **Güçlü Çizgi** (`#C9C6BC`): Gölge yerine katman ayıran `1px` sessiz çerçeveler ve input sınırları.
- **Kömür Mürekkebi** (`#18181B`): Birincil metinler, başlıklar, aktif ikonlar ve fiyat rakamları (`16.5:1` kontrast).
- **Grafit İkincil** (`#52525B`): Yardımcı açıklamalar, tablo meta bilgileri ve pasif ikonlar (`7.5:1` kontrast).
- **Kül Soluk** (`#71717A`): Zaman damgaları, placeholder metinleri (`4.8:1` kontrast — asla daha açık gri kullanılmaz).

### Primary (Renk 3 — Tek Ana Vurgu)
- **Derin Ege Laciverti** (`#0F4C81`), hover **Koyu Ege** (`#0A365C`), açık zemin **Ege İzi** (`#EFF6FF`):
  - Yalnızca ekranın **birincil aksiyon butonu**, aktif sol menü seçimi, klavye odak halkası (`focus-visible`) ve `Rezerve` masa etiketi için kullanılır.
  - **Müşteri Web App Marka Kuralı:** Çoklu kiracı (multi-tenant) yapıda her işletme Müşteri Ekranı'nda yalnızca bu 3. renk yuvasını (tek ana vurgu rengini) kendi marka rengiyle değiştirebilir; sistem kayıt sırasında beyaz metinle en az `4.5:1` kontrastı otomatik zorlar.

### Operasyonel Sinyal Renkleri (Sadece Gerçek Durum Sinyali)
Dekorasyon değil, hatayı önleyen yüksek hızlı durum sinyalleridir ve **asla renkli nokta (dot) veya parlak dış çerçeve olmadan, mutlaka metin etiketi + 14px Lucide ikon ile birlikte** kullanılır:
- **Onay / Boş / Ödendi** (`#15803D` metin, `#F0FDF4` düz zemin): Masa `Boş`, hesap `Ödendi — Çıkabilir`.
- **Dikkat / Dolu / Bekliyor** (`#92400E` metin, `#FFFBEB` düz zemin): Masa `Dolu`, garson onayı bekleyen sipariş, kritik stok uyarısı, offline kuyruk şeridi.
- **Engel / Kilit / Hata** (`#B91C1C` metin, `#FEF2F2` düz zemin): **Sıkı Hesap Kilidi** (`Ödenmemiş Borç`), Yönetici PIN zorla çıkış uyarısı, `Kara Liste` kapı uyarısı, başarısız yazıcı işi.

### Fiziksel Ortam İstisnası: Mutfak Ekranı (KDS)
- **KDS Koyu Zemini** (`#141416` zemin, `#1E1E22` sipariş fiş kartı, `#F4F4F5` metin): Karanlık veya buharlı mutfak/bar ortamında göz kamaşmasını önlemek için yalnızca Mutfak KDS ekranı koyu yüzeyde çalışır; tüm dış mekan/garson/admin/müşteri ekranları varsayılan yüksek kontrastlı aydınlık temadadır.

### Named Rules
- **The 3-Color Chrome Rule.** Navigasyon, başlıklar, formlar ve butonların %95'i yalnızca Kireçtaşı yüzeyi, Kömür mürekkebi ve Derin Ege vurgusunu kullanır. Üçüncü bir dekoratif renk eklemek yasaktır.
- **The Silent-Healthy Rule.** Sistem ve ağ bağlantısı normalken ekranda "Bağlantı aktif", "Çevrimiçi" veya yeşil nokta gösterilmez. Sağlık sessizdir; yalnızca kopma, gecikme veya arıza olduğunda görünür uyarı çıkar.
- **The Signal-Not-Paint Rule.** Yeşil, kehribar ve kırmızı asla büyük arka planlara, kart duvarlarına, başlıklara veya renkli çerçeveli haplara boyanmaz; yalnızca sakin, çerçevesiz düz durum etiketlerinde ve kritik hata şeritlerinde kullanılır.

---

## Typography

**Interface Font:** `IBM Plex Sans, system-ui, sans-serif` — Türkçe karakterlerde (`ğ, ş, ı, İ, ö, ü, ç`) kusursuz optik denge, güneş altında yüksek x-height okunabilirliği ve sıfır "generic şablon" hissi.
**Data / Mono Font:** `IBM Plex Mono, ui-monospace, monospace` — Yalnızca para tutarları (`1.450,00 TL`), masa numaraları (`P-14`), QR geri sayımı (`00:24`), PIN noktaları ve saat damgalarında kullanılır; asla süs olarak başlıklara konmaz.

### Hierarchy
Sabit `rem` ölçeği (`1.15–1.2` sıkı oran; akışkan `clamp()` kullanılmaz) ve yalnızca `400`, `500`, `600` ağırlıkları kullanılır:
- **Page Title** (`600`, `1.5rem / 24px`, line-height `1.25`, tracking `-0.02em`): Ekranın tek ana başlığı (ör. `Giriş / Çıkış`, `Masalar`).
- **Section Title** (`600`, `1.125rem / 18px`, line-height `1.3`, tracking `-0.01em`): Panel, çekmece (drawer) ve tablo grup başlıkları.
- **Body** (`400`, `0.9375rem / 15px`, line-height `1.5`): Tüm ana içerik, liste satırları ve form girişleri (uzun metinlerde max `65–75ch`).
- **Label** (`500`, `0.875rem / 14px`, line-height `1.35`): Form etiketleri, buton yazıları, sol menü bağlantıları ve tablo sütun başlıkları.
- **Caption** (`400`, `0.8125rem / 13px`, line-height `1.4`): Yardımcı ipuçları, zaman damgaları ve ikincil alt bilgiler (ekranın hiçbir yerinde `12px` altına inilmez).
- **Figure Mono** (`500`, `0.9375rem` veya özet toplamda `1.5rem`, `font-variant-numeric: tabular-nums`): Fiyatlar, kalan borç, kişi sayısı ve sayaçlar; her tabloda sağa yaslı tek format (`1.450,00 TL`).

### Named Rules
- **The Plain Sentence Rule.** Her başlık, buton, sekme ve grup etiketi düz Türkçe cümle düzeninde yazılır (`Canlı Operasyon`, `Masaya oturt`). Tamamı büyük harfli ve harf aralığı açılmış üst etiketler (`CANLI OPERASYON`, `tracking-widest`) kesin olarak yasaktır.
- **The Zero-Dev-Jargon Rule.** İşletme ve müşteri ekranlarında `PostgreSQL`, `Redis`, `epoch ms`, `RLS`, `00-foundation`, `İzole mekan kabuğu`, `API`, `UUID` gibi yazılım veya altyapı terimleri asla görünmez. Tüm metinler restoran sahibi, garson ve misafirin günlük Türkçe/İngilizce dilinde yazılır.

---

## Layout

Tüm boşluklar katı **4px ızgarasına** oturur ve aynı seviyedeki öğeler her ekranda **birebir aynı piksel aralığını** paylaşır.

### Katı Boşluk Ritmi Tablosu (Strict Spacing Rhythm)

| Bölge / İlişki | Sabit Değer | Tailwind Karşılığı | Kural |
| :--- | :---: | :---: | :--- |
| **İkon + Metin (Buton, Menü, Etiket içi)** | `8px` | `gap-2` | Tek tip, asla `6px` veya `10px` karışmaz |
| **Üst Bar & Araç Çubuğu Öğeleri Arası** | `16px` | `gap-4` | Aynı satırdaki her kontrol arası eşit `16px` |
| **Form Alanları / Kart İçi Satırlar Arası** | `16px` | `gap-4` | Tüm formlarda ve çekmecelerde sabit |
| **Sayfa Bölümleri (Sections) Arası** | `24px` | `gap-6` | Kart/tablo blokları arası eşit ritim |
| **Sol Menü Satırları Arası** | `4px` | `gap-1` | Grup içi sıkı bağ |
| **Sol Menü Grupları Arası** | `24px` | `gap-6` | Gruplar arası net ayrım |
| **Kart / Panel İç Boşluğu** | `20px–24px` | `p-5` / `p-6` | Eş düzey kartlar aynı padding'i alır |

### 1. İşletme Admin Paneli (Masaüstü `≥ 1024px` — Yönetici)
- **Sabit Sol Menü (`256px` genişlik, `#F2F1ED` zemin, sağda `1px #E4E2DA` çizgi):**
  - **Mekan Başlık Bloğu:** `min-h-14 py-3 px-4` — işletme adı tek satırda kelimenin ortasından `...` ile kesilmez; en fazla **2 satıra (`line-clamp-2`, `15px`, `leading-[1.3]`)** temizce sarar, altında `4px` boşlukla şube adı (`13px`, `#52525B`) yer alır.
  - 12 modül **3 mantıksal gruba** ayrılır; her satır `36px` yüksekliğinde, `18px` Lucide ikon + `8px` (`gap-2`) boşlukla hizalıdır:
    - **Canlı Operasyon:** `Akış`, `Giriş / Çıkış`, `Masalar`, `Siparişler`, `Çağrılar`
    - **Katalog & Stok:** `Menü`, `Envanter`, `Kampanyalar`
    - **Yönetim:** `Müşteriler`, `Personeller`, `Şubeler` *(Faz 2)*, `Kurulum`
- **Üst Bar (`56px` yükseklik, `#FFFFFF`, `px-8`):**
  - Solda aktif sayfa adı (`Page Title`).
  - Sağda tek yatay çizgide, aralarında sabit **`16px` (`gap-4`)** boşlukla yalnızca 2 sakin öğe (sistem çevrimiçiyken bağlantı rozeti GÖSTERİLMEZ):
    1. **Tek Birleşik Personel / PIN Geçiş Kontrolü** (`36px` yükseklik, `#FFFFFF`, `1px #E4E2DA` çizgi, `6px` köşe, `px-3`, `gap-2`, tek satır): `[KeyRound 16px]` **`Deniz Kaya`** `·` `Yönetici` — 2 satırlı dağınık metin ve ayrı "PIN değiştir" butonu yoktur; tıklayınca ortak cihaz hızlı PIN geçiş penceresi açılır.
    2. *(Sadece o ekranda varsa)* **Tek Birincil Aksiyon Butonu** (`#0F4C81`, aynı `36px–40px` üst bar yüksekliğiyle tam hizalı).
- **İçerik Alanı:** Akışkan genişlik (max `1440px`), sayfa kenar boşluğu `24px–32px`. Henüz kodlanmamış modüllerde geliştirici/servis tablosu yerine yalnızca tek sade boş durum mesajı gösterilir.

### 2. Garson & Kapı Görevlisi (Mobil `< 768px` — Tek Elle Saha Kullanımı)
- Sol menü gizlenir; ekranın altında sabit **`64px` yüksekliğinde 4 sekmeli alt çubuk** bulunur:
  1. `QR Tara` *(Varsayılan odak — tek tık kamera açar)*
  2. `Masalar`
  3. `Siparişler` *(Bekleyen müşteri onay sayısı ile)*
  4. `Çağrılar` *(Aktif çağrı sayısı ile)*
- Tüm mobil aksiyon butonları ve masa seçim kutuları en az **`48px × 48px`** dokunma alanına sahiptir.
- **Bağlantı Kopması Şeridi:** Yalnızca internet gerçekten kesildiğinde en üstte sabit kehribar şerit görünür: `İnternet bağlantısı koptu · 2 işlem kuyrukta bekliyor`.

### 3. Adisyon / Kasa (Tablet Yatay `≥ 768px`)
- İki kolonlu bölünmüş ekran: Solda `%62` bölge/masa veya kategori/ürün ızgarası, sağda `%38` sabit canlı masa adisyonu ve altta sabit ödeme/onay çubuğu.

### 4. Müşteri Web App (Mobil Öncelikli, max `480px` ortalı)
- Sıfır sol menü, sıfır başlık üstü etiket/hap, sıfır teknik kod veya "Çevrimiçi" rozeti; tek kolonlu sade misafir akışı:
  - Üstte mekan adı/logosu (en fazla 2 satıra sarabilir, kırpılmaz) + sade `TR / EN` dil düğmesi.
  - Giriş öncesi: 3 alanlı tek adım form (Telefon → SMS Kod → Ad-Soyad + KVKK).
  - Giriş sonrası: Ortada yüksek kontrastlı **Dinamik TOTP QR Kartı** + 30 sn düz ilerleme çubuğu + altında aktif masa/hesap özeti ve sadece 2 sakin düğme (`Garson çağır`, `Hesap iste`) + `Menüyü gör`.

---

## Elevation & Depth

Bu tasarım sistemi **düz tonal katmanlama (Flat Tonal Layering)** kullanır. Kartlar ve paneller gölgeyle değil, `#FAFAF8` zemin üzerinde `#FFFFFF` yüzey ve `1px solid #E4E2DA` sınırla ayrılır.

- **Seviye 0 (Zemin):** `#FAFAF8` — Gölge yok.
- **Seviye 1 (Panel / Tablo / Kart):** `#FFFFFF` + `1px solid #E4E2DA` — Gölge yok.
- **Seviye 2 (Açılır Menü / Çekmece / Kritik Modal):** `#FFFFFF` + `1px solid #C9C6BC` + tek yumuşak nötr gölge: `0 8px 24px rgba(24, 24, 27, 0.08)`.
- **Renkli gölge, parıltı (glow) ve `backdrop-filter` dekorasyonu kesin olarak yoktur.**

---

## Shapes

Keskin, güvenilir ve düzenli köşe geometrisi kullanılır; "her şeyi hap (pill) yapma" alışkanlığı yasaktır:
- **Kontroller (`6px`):** Butonlar, metin kutuları, seçiciler, tablo filtreleri ve durum etiketleri (`4px–6px`).
- **Paneller & Kartlar (`10px`):** Veri tabloları, masa kartları, özet kutuları.
- **Çekmece (Drawer) & Kritik Modallar (`14px`):** Sağdan açılan detay çekmeceleri ve Yönetici PIN onay pencereleri.
- **İç İçe Yarıçap Kuralı:** İç öğenin yarıçapı dış kapsayıcının yarıçapından küçük olur (`iç = dış - boşluk`, minimum `4px`).
- **Tek Taraflı Kalın Şerit Yasağı:** Kartların sol kenarına kalın renkli şerit (`border-l-4`) çekilmez.

---

## Components

Tüm etkileşimli bileşenler `shadcn/ui (Radix)` temelli olup şu **7 durumu eksiksiz** taşır: `default`, `hover`, `focus-visible` (`2px solid #0F4C81`, `2px offset`), `active` (`scale(0.98)`), `disabled` (`opacity: 0.45`, `cursor: not-allowed`), `loading` (iskelet/skeleton), `error` (`#B91C1C` sınır + altında net çözüm mesajı).

### 1. Buttons (Sadece 3 Varyant + 1 Tehlikeli)
- **Birincil (Primary):** `#0F4C81` zemin, `#FFFFFF` metin, `44px` masaüstü / `48px` mobil yükseklik (üst barda kompakt `36px`), `6px` köşe, ikon+metin `8px` (`gap-2`). Her görünümde **en fazla 1 tane**.
- **İkincil (Secondary):** `#FFFFFF` zemin, `1px solid #C9C6BC`, `#18181B` metin.
- **Sessiz (Ghost):** Şeffaf zemin, `#52525B` metin, hover'da `#F2F1ED`.
- **Tehlikeli / Kilit Aksiyonu (Danger):** `#B91C1C` zemin, `#FFFFFF` metin — yalnızca iptal, silme veya Yönetici Zorla Çıkış onayında.

### 2. Status Labels (`StatusBadge` — Noktasız, Çerçevesiz, Sade)
- **Yuvarlak nokta (`showDot`) ve parlak renkli dış çerçeve (`border-[#BBF7D0]` / `border-[#BFDBFE]`) kesin olarak yasaktır.**
- Görünüm: `4px` köşeli, `px-2 py-0.5`, `13px` orta ağırlıkta metin + `14px` tek çizgi Lucide ikon (`gap-1.5`), çerçevesiz yumuşak düz zemin (`#F0FDF4`, `#FFFBEB`, `#FEF2F2`, `#EFF6FF` veya nötr `#F2F1ED`).
- Sabit sözlük: `Boş`, `Dolu`, `Rezerve`, `Ödendi — Çıkış bekliyor`, `Borç kilidi`, `VIP`, `Kara liste`. *"Çevrimiçi / Bağlantı aktif / İzole mekan kabuğu"* için rozet üretilmez.

### 3. Data Tables (Envanter, Müşteriler, Aktif Girişler, Akış)
- Başlık satırı `#F2F1ED`, satır yüksekliği `48px`, satır arası `1px #E4E2DA` çizgi; zebra boyama yok.
- Metinler sola, tüm sayılar ve tutarlar `IBM Plex Mono` ile sağa hizalı.
- Yüklenirken satır iskeleti (**skeleton rows**) gösterilir.
- Boş durumlar doğrudan tek net cümle ve (varsa) tek aksiyon içerir; geliştirici/mimari açıklaması içermez.

### 4. Drawer (Detay) vs Blocking Modal (Yüksek Risk)
- **Sağdan Çekmece / Alt Sheet (`Drawer`):** Masa detayı, müşteri profili, manuel misafir ekleme ve düzenleme formları için kullanılır.
- **Engelleyici Modal (`Dialog`):** Yalnızca kritik onaylarda kullanılır: **Yönetici PIN Doğrulama**, **Ortak Cihaz Personel PIN Geçişi**, **Sıkı Hesap Kilidi Engeli**, **Masa Taşıma Onayı**.

### 5. İmza Bileşenler (Modül 1: Giriş / Çıkış Ekran Anatomisi)
- **Akıllı QR Tarayıcı Ekranı (Garson Mobil):**
  - Ekranın üst `%55`'i sade kamera vizörü (sadece ince beyaz köşe kılavuzları, lazer animasyonu yok).
  - Alt `%45`'te tek tık **`Manuel misafir girişi`** ve son 3 tarama özeti.
  - QR okunduğu anda alttan temiz **Sonuç Kartı (Bottom Sheet)** açılır:
    - *Giriş ise:* Müşteri Ad-Soyad, geçmiş ziyaret sayısı (`4. ziyaret`), varsa `VIP` / kırmızı `Kara liste` etiketi, Bölge filtreli masa seçici, `+ Refakatçi` sayacı (`- 0 +`) ve tek büyük **`Masaya oturt`** butonu.
    - *Çıkış ise:* Oturduğu masa (`Plaj 14`), refakatçi sayısı, `IBM Plex Mono` ile Kalan Borç (`0,00 TL` veya `1.450,00 TL`). Borç `0,00 TL` ise **`Çıkışı onayla`**; borç `> 0` ise kırmızı **`Açık hesap var — Çıkış engellendi`** kartı ve altında yalnızca Yönetici için sessiz **`Yönetici PIN ile zorla kapat`** bağlantısı.

### Motion (Hareket Kuralları)
- Tüm durum geçişleri **`150ms–200ms`**, `cubic-bezier(0.2, 0, 0, 1)`.
- Yalnızca `color`, `background-color`, `border-color`, `opacity` ve `transform` canlandırılır.
- Açılış animasyonu, `animate-pulse` veya dekoratif hareket kesin olarak yasaktır.

---

## Do's and Don'ts

### Do:
- **Do** tüm arayüz kabuğunu 3 renk disiplininde tut (`#FAFAF8` / `#FFFFFF` yüzey, `#18181B` mürekkep, `#0F4C81` tek ana vurgu).
- **Do** aynı satırdaki tüm üst bar ve araç çubuğu öğeleri arasında birebir eşit **`16px` (`gap-4`)** boşluk ve tek yatay hizalama kullan.
- **Do** normal/çevrimiçi durumda bağlantı göstergesi gizle (**Sessizlik = Sağlıklı**); yalnızca kesinti/arızada uyarı göster.
- **Do** işletme adını sol menüde ve müşteri üst barında `line-clamp-2` ile temizce sar; asla kelimenin ortasından `...` ile kırpma.
- **Do** her ekranda ve pencerede yalnızca **1 adet birincil (`#0F4C81`) buton** bulundur.
- **Do** tüm fiyat, borç, saat ve sayaç değerlerini `IBM Plex Mono` + `tabular-nums` ile tek formatta (`1.450,00 TL`) sağa yaslı yaz.
- **Do** garson ve adisyon dokunmatik kontrollerini en az `48px` yüksekliğinde, metinleri en az `13px` (`15px` gövde) boyutunda tasarla.
- **Do** tüm ikonları yalnızca `Lucide Icons` setinden, tek çizgi kalınlığında (`1.75px`) kullan.

### Don't:
- **Don't** başında renkli yuvarlak nokta (`●`) olan çerçeveli durum hapları (`● Çevrimiçi`, `● İzole mekan kabuğu`, `● Bağlantı aktif`, `● Yönetici`) kullanma.
- **Don't** başlıkların üstüne küçük etiket/rozet (eyebrow/kicker pill) yerleştirme.
- **Don't** işletme veya müşteri ekranlarında `PostgreSQL`, `Redis`, `epoch ms`, `RLS`, `00-foundation`, `İzole mekan kabuğu` gibi teknik geliştirici terimleri gösterme.
- **Don't** üst barda 2 satırlı havada duran isim/rol metni ile ayrı "PIN değiştir" butonunu yan yana sıkıştırma; tek satır birleşik `[🔑 Ad Soyad · Rol]` kontrolü kullan.
- **Don't** gradyan, glow, renkli gölge, cam/blur süslemesi, emoji ikon, tamamı büyük harfli üst etiket (`tracking-widest`), kart içinde kart, sol kalın şerit (`border-l-4`) veya ünlem işareti kullanma.
- **Don't** aynı bileşen grubunda keyfi farklı boşluklar (`gap-2` ile `gap-3` karıştırmak gibi) kullanma; Katı Boşluk Ritmi Tablosu'na uy.
