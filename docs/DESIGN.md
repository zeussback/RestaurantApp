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

<!-- Pre-implementation normative design system built with Impeccable (Operate + Distill + Craft-Floor). Re-run /impeccable document after first coded module ships to sync live tokens and sidecar. -->

## Overview

**Creative North Star: "Sakin Liman Defteri"**

Bu platform bir vitrin veya pazarlama sitesi değil; Çeşme'nin 40°C öğle güneşinde 150 masalı bir beach club'ı ve gece yarısına uzanan restoran servisini tek bir hata olmadan yöneten bir **Operate (Operasyon)** aracıdır. Arayüzün en büyük başarısı, kullanıcının dikkatini kendi süsüne çekmemesi ve görevle kullanıcı arasındaki tüm engelleri yok etmesidir. Bir garson güneş altında tek elle 1 saniyede QR okutabilmeli, kasa personeli tereddüt etmeden borç kilidini okuyabilmeli, işletme sahibi aradığı her ayarı ilk bakışta bulabilmelidir.

Görsel dilimiz bilinçli olarak **3 renkli, minimalist ve düz (flat)** bir disipline dayanır: sıcak kireçtaşı kağıt zemini, keskin kömür mürekkebi ve tek bir derin Ege laciverti ana vurgu. AI-slop alışkanlıklarının tamamı — mor/mavi gradyanlar, parlayan neon gölgeler, emoji ikonlar, cam/blur süsleri, kart içinde kartlar ve bağırarak konuşan büyük harfli üst etiketler — kesin olarak yasaktır.

**Key Characteristics:**
- **Görev Önceliği:** Her ekranda tek bir belirgin birincil aksiyon vardır; ikincil aksiyonlar sakin nötr yüzeyde kalır.
- **Güneş Işığı Okunabilirliği:** Birincil metin kontrastı `16:1`, ana buton kontrastı `8.8:1` üzerindedir (WCAG AAA hedefi).
- **Kazanılmış Tanıdıklık:** İcat edilmiş garip kontroller yerine herkesin ilk saniyede anladığı standart web bileşenleri (`Tailwind CSS` + `shadcn/ui Radix` + `Lucide Icons`).
- **İmza Detay (Signature Move):** Tüm canlı sayılar, fiyatlar, masa numaraları ve QR sayaçları `IBM Plex Mono` + `tabular-nums` hizalamasıyla milimetrik kolon disipliniyle akar; canlı bağlantılı durum noktası yalnızca gerçekten canlı olan akışlarda (ör. Print Bridge bağlantısı, açık masa süresi) kullanılır.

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

### Operasyonel Sinyal Renkleri (Sadece Anlam Taşıyan Durumlar)
Dekorasyon değil, hatayı önleyen yüksek hızlı durum sinyalleridir ve **asla tek başına renge güvenmeden mutlaka metin etiketi + ikon ile birlikte** kullanılır:
- **Onay / Boş / Ödendi** (`#15803D` metin, `#F0FDF4` zemin): Masa `Boş`, hesap `Ödendi — Çıkabilir`, Print Bridge `Çevrimiçi`.
- **Dikkat / Dolu / Bekliyor** (`#92400E` metin, `#FFFBEB` zemin): Masa `Dolu`, garson onayı bekleyen sipariş, kritik stok uyarısı, offline kuyruk şeridi.
- **Engel / Kilit / Hata** (`#B91C1C` metin, `#FEF2F2` zemin): **Sıkı Hesap Kilidi** (`Ödenmemiş Borç`), Yönetici PIN zorla çıkış uyarısı, `Kara Liste` kapı uyarısı, başarısız yazıcı işi.

### Fiziksel Ortam İstisnası: Mutfak Ekranı (KDS)
- **KDS Koyu Zemini** (`#141416` zemin, `#1E1E22` sipariş fiş kartı, `#F4F4F5` metin): Karanlık veya buharlı mutfak/bar ortamında göz kamaşmasını önlemek için yalnızca Mutfak KDS ekranı koyu yüzeyde çalışır; tüm dış mekan/garson/admin/müşteri ekranları varsayılan yüksek kontrastlı aydınlık temadadır.

### Named Rules
- **The 3-Color Chrome Rule.** Navigasyon, başlıklar, formlar ve butonların %95'i yalnızca Kireçtaşı yüzeyi, Kömür mürekkebi ve Derin Ege vurgusunu kullanır. Üçüncü bir dekoratif renk eklemek yasaktır.
- **The Signal-Not-Paint Rule.** Yeşil, kehribar ve kırmızı asla büyük arka planlara, kart duvarlarına veya başlıklara boyanmaz; yalnızca küçük durum rozetlerinde, hata şeritlerinde ve kritik onay butonlarında görünür.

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
- **The Plain Sentence Rule.** Her başlık, buton, sekme ve grup etiketi düz Türkçe cümle düzeninde yazılır (`Canlı Operasyon`, `Masaya oturt`). Tamamı büyük harfli ve harf aralığı açılmış (`CANLI OPERASYON`, `tracking-widest`) üst etiketler kesin olarak yasaktır.

---

## Layout

Tüm boşluklar katı **4px ızgarasına** oturur (`4, 8, 12, 16, 20, 24, 32px`). Gruplar içi boşluk her zaman gruplar arası boşluktan küçüktür; başlıklardan önceki üst boşluk, alt boşluktan büyüktür.

### 1. İşletme Admin Paneli (Masaüstü `≥ 1024px` — Yönetici)
- **Sabit Sol Menü (`240px` genişlik, `#F2F1ED` zemin, sağda `1px #E4E2DA` çizgi):** 12 modül kafa karıştırmaması için tam **3 mantıksal gruba** ayrılır; her satır `36px` yüksekliğinde, `18px` Lucide ikon + `10px` boşlukla hizalıdır:
  - **Canlı Operasyon:** `Akış`, `Giriş / Çıkış`, `Masalar`, `Siparişler`, `Çağrılar`
  - **Katalog & Stok:** `Menü`, `Envanter`, `Kampanyalar`
  - **Yönetim:** `Müşteriler`, `Personeller`, `Şubeler` *(Faz 2)*, `Kurulum`
- **Üst Bar (`56px` yükseklik, `#FFFFFF`):** Solda aktif sayfa adı, sağda yalnızca 3 sakin öğe: Print Bridge/Bağlantı durumu noktası, aktif personel + hızlı PIN değiştirme düğmesi ve (sadece o ekranın varsa) **tek birincil aksiyon butonu**.
- **İçerik Alanı:** Akışkan genişlik (max `1440px`), sayfa kenar boşluğu `24px–32px`.

### 2. Garson & Kapı Görevlisi (Mobil `< 768px` — Tek Elle Saha Kullanımı)
- Sol menü gizlenir; ekranın altında sabit **`64px` yüksekliğinde 4 sekmeli alt çubuk** bulunur:
  1. `QR Tara` *(Varsayılan odak — tek tık kamera açar)*
  2. `Masalar`
  3. `Siparişler` *(Bekleyen müşteri onay rozeti ile)*
  4. `Çağrılar` *(Aktif çağrı sayısı ile)*
- Tüm mobil aksiyon butonları ve masa seçim kutuları en az **`48px × 48px`** dokunma alanına sahiptir.
- **Bağlantı Kopması Şeridi:** İnternet kesildiğinde en üstte sabit kehribar şerit görünür: `Bağlantı koptu · 2 işlem kuyrukta bekliyor`.

### 3. Adisyon / Kasa (Tablet Yatay `≥ 768px`)
- İki kolonlu bölünmüş ekran: Solda `%62` bölge/masa veya kategori/ürün ızgarası, sağda `%38` sabit canlı masa adisyonu ve altta sabit ödeme/onay çubuğu.

### 4. Müşteri Web App (Mobil Öncelikli, max `480px` ortalı)
- Sıfır sol menü, sıfır karmaşa; tek kolonlu dikey akış:
  - Üstte mekan logosu + küçük TR/EN dil değiştirici.
  - İlk ekran (Giriş öncesi): 3 alanlı tek adım form (Telefon → SMS Kod → Ad-Soyad + KVKK).
  - Giriş sonrası ana ekran: Ortada büyük yüksek kontrastlı **Dinamik TOTP QR Kartı** + 30 sn düz ilerleme çubuğu + altında aktif masa/hesap özeti ve sadece 2 sakin düğme (`Garson çağır`, `Hesap iste`) + `Menüyü gör`.

---

## Elevation & Depth

Bu tasarım sistemi **düz tonal katmanlama (Flat Tonal Layering)** kullanır. Kartlar ve paneller gölgeyle değil, `#FAFAF8` zemin üzerinde `#FFFFFF` yüzey ve `1px solid #E4E2DA` sınırla ayrılır.

- **Seviye 0 (Zemin):** `#FAFAF8` — Gölge yok.
- **Seviye 1 (Panel / Tablo / Kart):** `#FFFFFF` + `1px solid #E4E2DA` — Gölge yok.
- **Seviye 2 (Açılır Menü / Çekmece / Kritik Modal):** `#FFFFFF` + `1px solid #C9C6BC` + tek yumuşak nötr gölge: `0 8px 24px rgba(24, 24, 27, 0.08)`.
- **Renkli gölge, parıltı (glow) ve `backdrop-filter` dekorasyonu kesin olarak yoktur.** (Yalnızca kritik onay modallarında arkaplanı sakinleştirmek için düz `rgba(24, 24, 27, 0.45)` perde kullanılır.)

---

## Shapes

Keskin, güvenilir ve düzenli köşe geometrisi kullanılır; "her şeyi hap (pill) yapma" alışkanlığı yasaktır:
- **Kontroller (`6px`):** Butonlar, metin kutuları, seçiciler, tablo filtreleri ve küçük durum rozetleri (`4px–6px`).
- **Paneller & Kartlar (`10px`):** Veri tabloları, masa kartları, özet kutuları.
- **Çekmece (Drawer) & Kritik Modallar (`14px`):** Sağdan açılan detay çekmeceleri ve Yönetici PIN onay pencereleri.
- **İç İçe Yarıçap Kuralı:** İç öğenin yarıçapı dış kapsayıcının yarıçapından küçük olur (`iç = dış - boşluk`, minimum `4px`).
- **Tek Taraflı Kalın Şerit Yasağı:** Kartların sol kenarına kalın renkli şerit (`border-l-4`) çekilmez; durum her zaman açık bir metin rozeti + küçük ikonla gösterilir.

---

## Components

Tüm etkileşimli bileşenler `shadcn/ui (Radix)` temelli olup şu **7 durumu eksiksiz** taşır: `default`, `hover`, `focus-visible` (`2px solid #0F4C81`, `2px offset`), `active` (`scale(0.98)`), `disabled` (`opacity: 0.45`, `cursor: not-allowed`), `loading` (iskelet/skeleton veya satır içi spinner + metin sabit), `error` (`#B91C1C` sınır + altında net çözüm mesajı).

### 1. Buttons (Sadece 3 Varyant + 1 Tehlikeli)
- **Birincil (Primary):** `#0F4C81` zemin, `#FFFFFF` metin, `44px` masaüstü / `48px` mobil yükseklik, `6px` köşe. Her görünümde/modalda **en fazla 1 tane**.
- **İkincil (Secondary):** `#FFFFFF` zemin, `1px solid #C9C6BC`, `#18181B` metin.
- **Sessiz (Ghost):** Şeffaf zemin, `#52525B` metin, hover'da `#F2F1ED`.
- **Tehlikeli / Kilit Aksiyonu (Danger):** `#B91C1C` zemin, `#FFFFFF` metin — yalnızca iptal, silme veya Yönetici Zorla Çıkış onayında.

### 2. Status Badges (Durum Rozetleri)
- Küçük `6px` köşeli, `13px` orta ağırlıkta metin + `14px` Lucide ikon (veya `6px` nokta).
- Sabit sözlük: `Boş` (Yeşil iz), `Dolu` (Kehribar iz), `Rezerve` (Ege izi), `Ödendi — Çıkış bekliyor` (Yeşil iz + kilit açık ikonu), `Borç kilidi` (Kırmızı iz + kilit ikonu), `VIP` (Kömür çerçeveli nötr), `Kara liste` (Kırmızı iz + uyarı üçgeni).

### 3. Data Tables (Envanter, Müşteriler, Aktif Girişler, Akış)
- Başlık satırı `#F2F1ED`, satır yüksekliği `48px`, satır arası `1px #E4E2DA` çizgi; zebra boyama yok.
- Metinler sola, tüm sayılar ve tutarlar `IBM Plex Mono` ile sağa hizalı.
- Yüklenirken tam ekran dönen spinner yerine satır iskeleti (**skeleton rows**) gösterilir.
- Boş durumlar ("Henüz kayıt yok" değil) doğrudan ne yapılacağını söyler: ör. `Bu bölgede aktif giriş yok` + `QR tara` aksiyonu.

### 4. Drawer (Detay) vs Blocking Modal (Yüksek Risk)
- **Sağdan Çekmece / Alt Sheet (`Drawer`):** Masa detayı, müşteri profili, manuel misafir ekleme ve düzenleme formları için kullanılır (arka plandaki masa haritası bağlamı kaybolmaz).
- **Engelleyici Modal (`Dialog`):** Yalnızca geri dönüşü kritik aksiyonlarda kullanılır: **Yönetici PIN Doğrulama** (4–6 büyük rakam tuş takımı + zorunlu gerekçe seçici), **Sıkı Hesap Kilidi Engeli**, **Masa Taşıma Onayı**.

### 5. İmza Bileşenler (Modül 1: Giriş / Çıkış Ekran Anatomisi)
- **Akıllı QR Tarayıcı Ekranı (Garson Mobil):**
  - Ekranın üst `%55`'i sade kamera vizörü (sadece ince beyaz köşe kılavuzları, gereksiz lazer animasyonu yok).
  - Alt `%45`'te tek tık **`Manuel misafir girişi`** ve son 3 tarama özeti.
  - QR okunduğu anda alttan temiz **Sonuç Kartı (Bottom Sheet)** açılır:
    - *Giriş ise:* Müşteri Ad-Soyad, geçmiş ziyaret sayısı (`4. ziyaret`), varsa `VIP` / kırmızı `Kara liste` bandı, Bölge filtreli masa seçici, `+ Refakatçi` sayacı (`- 0 +`) ve tek büyük **`Masaya oturt`** butonu.
    - *Çıkış ise:* Oturduğu masa (`Plaj 14`), refakatçi sayısı, `IBM Plex Mono` ile Kalan Borç (`0,00 TL` veya `1.450,00 TL`). Borç `0,00 TL` ise yeşil **`Çıkışı onayla`**; borç `> 0` ise kırmızı **`Açık hesap var — Çıkış engellendi`** kartı ve altında yalnızca Yönetici için sessiz **`Yönetici PIN ile zorla kapat`** bağlantısı.

### Motion (Hareket Kuralları)
- Tüm durum geçişleri **`150ms–200ms`**, `cubic-bezier(0.2, 0, 0, 1)` (hızlı çıkış, sıfır yaylanma).
- Yalnızca `color`, `background-color`, `border-color`, `opacity` ve `transform` canlandırılır.
- Sayfa açılışında sırayla uçan kartlar, sürekli yanıp sönen `animate-pulse` rozetler veya dekoratif animasyonlar kesin olarak yasaktır.

---

## Do's and Don'ts

### Do:
- **Do** tüm arayüz kabuğunu 3 renk disiplininde tut (`#FAFAF8` / `#FFFFFF` yüzey, `#18181B` mürekkep, `#0F4C81` tek ana vurgu).
- **Do** her ekranda ve pencerede yalnızca **1 adet birincil (`#0F4C81`) buton** bulundur; diğer aksiyonları ikincil veya sessiz yap.
- **Do** tüm fiyat, borç, saat ve sayaç değerlerini `IBM Plex Mono` + `tabular-nums` ile tek formatta (`1.450,00 TL`) sağa yaslı yaz.
- **Do** garson ve adisyon dokunmatik kontrollerini en az `48px` yüksekliğinde, metinleri en az `13px` (`15px` gövde) boyutunda tasarla.
- **Do** tüm ikonları yalnızca `Lucide Icons` setinden, tek çizgi kalınlığında (`1.75px`) ve metin rengiyle aynı tonda kullan.
- **Do** hata ve kilit mesajlarında sorunu ve çözümü düz Türkçe ile net yaz (`Hesap ödenmedi (Kalan: 1.450,00 TL). Ödeme alındıktan sonra tekrar okutun.`).
- **Do** her bileşende `hover`, `focus-visible`, `disabled`, `loading (skeleton)` ve `error` durumlarını eksiksiz uygula.

### Don't:
- **Don't** gradyan arka plan, gradyan buton, gradyan metin, neon parıltı (glow), renkli gölge veya cam/blur süslemesi kullanma.
- **Don't** arayüz etiketlerinde, butonlarda, menülerde veya başlıklarda emoji (`🔥`, `✨`, `👋`, `🍽️`) kullanma.
- **Don't** tamamı büyük harfli ve harf aralığı açılmış üst başlık/kicker (`CANLI OPERASYON`, `HIZLI İŞLEMLER`) veya ünlem işaretli (`Hoş geldiniz!`, `Başarılı!`) metinler yazma.
- **Don't** kart içinde kart yerleştirme veya kartların sol kenarına kalın renkli şerit (`border-l-4`) ekleme.
- **Don't** 3 renk disiplini dışına çıkıp her kategoriye veya KPI kutusuna farklı gökkuşağı rengi verme; yeşil/kehribar/kırmızıyı yalnızca gerçek durum sinyallerine sakla.
- **Don't** garsonun veya müşterinin ekranını süslü mini grafiklerle (sparkline), gereksiz karşılama banner'larıyla veya açılış animasyonlarıyla kalabalıklaştırma.
- **Don't** basit düzenleme formları için gereksiz orta ekran modalları açma; bağlamı koruyan yan çekmece (drawer) veya satır içi düzenleme kullan.
