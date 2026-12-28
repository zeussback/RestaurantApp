# Çeşme Beach & Restoran Operasyon Platformu — Master Mimari ve Ürün Planı

> [!IMPORTANT]
> Bu doküman, 5 ay içinde gerçek saha koşullarında (Çeşme yaz sezonu yoğunluğunda) sıfır kesinti hedefiyle canlıya alınacak platformun **tek yetkili mimari ve ürün referansıdır (Single Source of Truth)**. Sonraki tüm kodlama sohbetleri bu dokümandaki kurallara, SQL veri modeline ve faz sırasına birebir bağlı kalarak ilerleyecektir. **Arayüz (UI/UX) görsel tasarımı** bilinçli olarak bu planın onayından sonraki ayrı aşamaya bırakılmıştır.

---

## 1. Onaylanan Temel Kararlar (Tasarım Ağacı Özeti)

5 tur boyunca netleştirilen tüm kök mimari ve iş kuralları aşağıdaki tabloda kilitlenmiştir:

| Alan | Kilitlenen Karar | Gerekçe & Saha Etkisi |
| :--- | :--- | :--- |
| **Platform Modeli** | Multi-Tenant SaaS + **İşletmeye Özel İzole Müşteri** | Birden fazla Çeşme mekanı aynı platformda çalışır; her işletmenin müşteri verisi, üyeliği ve geçmişi birbirinden tamamen izoledir (KVKK ve ticari gizlilik). |
| **Şube Hazırlığı** | SQL şemasında baştan `branch_id` zorunlu; çoklu şube arayüzü Faz 2 | İleride şubeli mekan eklendiğinde veritabanı yeniden yazılmaz. |
| **Adisyon & Ödeme** | Kendi adisyon sistemimiz + **Termal Yazıcı** + Harici Banka POS/ÖKC | Ödeme mevcut banka POS/ÖKC cihazından tahsil edilip sisteme işlenir (parçalı/Alman usulü ödeme destekli). |
| **Mekan & Masa Yapısı** | Esnek Bölgeler (`Plaj/Şezlong`, `Loca`, `Restoran`, `Bar`) + Çoklu Müşteri QR | Aynı masa/locaya birden fazla müşteri QR'ı bağlanabilir. |
| **Masa Durumları & Hareket** | Yalın 3 durum (`Boş` / `Dolu` / `Rezerve`) + **Masa Taşıma** | Plaj şezlongundan restoran masasına müşteri + açık adisyon atomik taşınır. |
| **Harcama Limiti** | Opsiyonel **Alt Harcama Limiti (Minimum Spend)** | Girişte ödeme alınmaz; çıkışta masanın toplamı limitin altındaysa fark otomatik adisyona eklenir. |
| **Müşteri Girişi & QR** | Telefon + SMS OTP + Ad-Soyad + KVKK (15 sn) + **Offline TOTP QR** + Manuel Misafir | 30 sn'de bir yenilenen kriptografik QR, plajda müşteri interneti çekmese bile ekran görüntüsü korumalı çalışır. |
| **Çıkış Güvenliği** | **Sıkı Hesap Kilidi** + Yönetici PIN Zorla Çıkış | Masanın hesabı tamamen ödenmeden QR çıkışı onaylanmaz; istisnalar sadece Yönetici PIN + zorunlu gerekçe ile loglanarak kapatılır. |
| **Müşteri Siparişi & Çağrı** | Her zaman **Garson Onaylı** (işletme açıp kapatabilir) + 2 Çağrı (`Garson Çağır`, `Hesap İste`) | Hatalı/yanlışlıkla verilen müşteri siparişlerinin mutfağa/yazıcıya düşmesi önlenir. |
| **Mutfak & Yazıcı** | **Hibrit KDS + Lokal Baskı Köprüsü (Print Bridge)** | Sipariş onayında ilgili istasyonun LAN termal yazıcısından otomatik fiş çıkar ve aynı anda KDS ekranına düşer. |
| **İptal / İkram / İndirim** | Mutfağa giden kalemlerde **Sadece Yönetici PIN** + Zorunlu Gerekçe | Saha kaçaklarını ve yetkisiz iptalleri engeller. |
| **Roller & Cihazlar** | 3 Ana Rol (`Yönetici`, `Garson`, `Mutfak`) + İnce Yetki Anahtarları + **4–6 Haneli PIN Geçişi** | Ortak POS/tabletlerde 1 saniyede personel değiştirilir; tüm performans doğru personele yazılır. |
| **Finansal Kapanış** | Tanımlı **İşletme Günü** (ör. 06:00–05:59) + **Gün Sonu Kasa Mutabakatı (Z Özeti)** | Gece yarısını geçen servisler bölünmez; nakit/POS/iptal/ikram mutabakatı günlük kapatılır. |
| **Teknoloji Yığını** | Uçtan uca **TypeScript**: Next.js PWA + **NestJS** + **Prisma** + **PostgreSQL** + **Redis** | Tek geliştirici + AI için en yüksek tip güvenliği, modülerlik ve yüksek SQL eşzamanlılığı. |
| **Dayanıklılık & Hosting** | **Türkiye Lokasyonlu** HA PostgreSQL (Primary+Standby, PITR) + **Offline-Toleranslı PWA** | KVKK yurt içi barındırma uyumu + kısa süreli internet kopmalarında sipariş kaybı ve çift kayıt olmaması. |

---

## 2. Sistem Mimarisi ve Yüksek Erişilebilirlik

Platform, tek bir **TypeScript Monorepo** (`pnpm` workspaces + Turborepo) içinde 3 web uygulaması (PWA), 1 modüler çekirdek backend servisi ve 1 hafif mekan-içi baskı köprüsünden oluşur.

```mermaid
flowchart TD
    subgraph ClientLayer["İstemci Katmanı (Next.js PWA - Offline Kuyruklu)"]
        CustApp["Müşteri Web App (QR Giriş, Menü, Hesap, Çağrı, Sipariş)"]
        AdminApp["İşletme Paneli (Yönetici, Garson, Mutfak KDS)"]
        PosApp["Adisyon & Kasa Ekranı (Tablet/POS, PIN Geçişli)"]
    end

    subgraph VenueLAN["Mekan İçi Yerel Ağ (LAN)"]
        PrintBridge["Lokal Print Bridge Agent (Kasa PC veya Raspberry Pi)"]
        Printers["Termal Yazıcılar (Mutfak / Sıcak / Bar / Nargile / Kasa)"]
    end

    subgraph CloudTR["Türkiye Lokasyonlu Bulut Altyapısı (KVKK Uyumlu)"]
        LB["HTTPS Yük Dengeleyici + WAF / DDoS Koruması"]
        API1["NestJS API & WebSocket Sunucusu (Node 1)"]
        API2["NestJS API & WebSocket Sunucusu (Node 2)"]
        Redis[("Redis Cluster (WS Pub/Sub, Rate Limit, OTP/Session)")]
        PGPrimary[("PostgreSQL Primary (ACID, RLS, Row Lock)")]
        PGStandby[("PostgreSQL Standby (Otomatik Failover + PITR)")]
        SMS["TR SMS Sağlayıcı (Netgsm / İleti Merkezi)"]
    end

    CustApp -->|HTTPS / WSS| LB
    AdminApp -->|HTTPS / WSS| LB
    PosApp -->|HTTPS / WSS| LB
    PrintBridge -->|Kalıcı WSS + Heartbeat| LB

    LB --> API1
    LB --> API2

    API1 <--> Redis
    API2 <--> Redis
    API1 --> PGPrimary
    API2 --> PGPrimary
    PGPrimary -.->|Sürekli Replikasyon| PGStandby
    API1 --> SMS
    PrintBridge -->|Raw ESC/POS TCP 9100| Printers
```

### Mimari İlkeler

1. **Modüler Monolit Backend (`NestJS`)**: İlk 5 ayda mikroservis karmaşıklığından kaçınılır; ancak her iş alanı kendi kesin sınırlarına sahip NestJS modülü olarak yazılır (`Tenants`, `Auth`, `CheckInOut`, `Tables`, `Menu`, `Inventory`, `Orders`, `TabBilling`, `Calls`, `Campaigns`, `Staff`, `Feed`, `PrintBridge`, `DayClose`).
2. **İki Katmanlı Tenant İzolasyonu**:
   - Uygulama katmanında her istekten zorunlu `tenant_id` ve `branch_id` bağlamı (`AsyncLocalStorage` / Prisma Middleware).
   - Veritabanı katmanında **PostgreSQL Row-Level Security (RLS)** politikaları ile bir yazılım hatası olsa bile Tenant A'nın Tenant B verisini okuması engellenir.
3. **Sıfır Tek Hata Noktası (No Single Point of Failure)**:
   - API katmanı en az **2 stateless instance** arkasında çalışır; WebSocket bağlantıları **Redis Pub/Sub Adapter** ile senkronize olur (biri yeniden başlasa veya deploy edilse bile sistem durmaz).
   - Veritabanı **Managed HA PostgreSQL (Primary + Hot Standby)** + sürekli WAL arşivleme (**Point-in-Time Recovery / PITR** — istenen dakikaya geri dönüş).
4. **Offline-Toleranslı PWA & Idempotency**:
   - Garson ve Adisyon ekranları, menüyü ve masa haritasını IndexedDB'de önbellekler.
   - Kısa süreli plaj Wi-Fi/baz istasyonu kopmalarında yeni sipariş, çağrı yanıtı veya QR tarama işlemleri istemcide bir **yazma kuyruğuna (IndexedDB Outbox)** benzersiz bir `idempotency_key` (UUID v4) ile yazılır. Bağlantı döndüğünde sırayla gönderilir; sunucu aynı `idempotency_key` ile gelen tekrar istekleri ikinci kez işlemez (**çift sipariş riski sıfır**).

---

## 3. Çekirdek Operasyon Akışları ve Kritik Uç Durumlar

### 3.1. Giriş / Çıkış, Offline TOTP QR ve Sıkı Hesap Kilidi

```mermaid
sequenceDiagram
    actor Guest as Müşteri (Telefon)
    actor Staff as Garson / Görevli
    participant API as NestJS + PostgreSQL
    actor Manager as Yönetici

    Note over Guest: 1. Mekana Giriş
    Guest->>API: Giriş QR'ı okutur (slug ile işletmeye özel URL)
    Guest->>API: Ad-Soyad + Telefon + KVKK Onayı
    API-->>Guest: SMS OTP gönderir (Rate-limited)
    Guest->>API: OTP doğrular
    API-->>Guest: Hesap oluşur + Cihaza şifreli TOTP Secret kaydedilir
    Note over Guest: Telefon interneti olmasa bile her 30 sn'de yenilenen QR üretir

    Note over Staff: 2. Masaya Oturtma
    Staff->>Guest: Dinamik QR'ı kamerayla okutur
    Staff->>API: QR token + Hedef Masa ID gönderir (idempotency_key)
    API->>API: TOTP doğrula (t-1, t, t+1 tolerans) + Masa kilitle (FOR UPDATE)
    API-->>Staff: Müşteri masaya bağlandı, Masa = DOLU (Açık Adisyon yoksa oluştur)

    Note over Staff: 3. Çıkış ve Sıkı Hesap Kilidi
    Staff->>Guest: Çıkış için dinamik QR'ı okutur
    Staff->>API: Çıkış isteği gönderir
    alt Masanın Kalan Borcu > 0 (veya Alt Harcama Limiti tamamlanmadı)
        API-->>Staff: ENGEL: "Açık hesap var (Kalan: X TL). Çıkış yapılamaz."
        opt İstisna (Örn: 4 kişiden 1'i erken çıkıyor veya QR okutmadan gitti)
            Manager->>API: Yönetici PIN + Zorunlu Gerekçe ile "Zorla Çıkış"
            API->>API: Çıkışı kapat + Yüksek öncelikli Audit/Akış kaydı yaz
        end
    else Masanın Hesabı Tamamen Kapandı (Kalan Borç = 0)
        API-->>Staff: Müşteri çıkışı onaylandı (Son misafir çıktıysa Masa = BOŞ)
    end
```

**Saha İstisnaları (Tasarım Garantileri):**
- **Şarjı bitik / telefonsuz / çocuk misafir:** Görevli **"Manuel Misafir Girişi"** ile isim/etiket (ör. `"Ahmet Bey Misafiri 2"`) açıp masaya bağlar; aynı Sıkı Hesap Kilidi kuralına tabidir.
- **Müşteri QR okutmadan mekanı terk etti:** Hesap ödendiğinde garson/kasa ekranı *"Bu masadaki 3 müşterinin çıkışı da yapılsın mı?"* tek tık onayı sunar; hesap ödenmeden ayrılma durumunda sadece **Yönetici PIN + Gerekçe** ile kapatılır ve Akış'ta kırmızı uyarı olarak kaydedilir.
- **Tekrar gelen müşteri:** Aynı mekana ertesi gün geldiğinde PWA oturumu açıksa doğrudan yenilenen QR'ını gösterir; kapalıysa sadece telefon + SMS OTP ile 5 saniyede oturum açar (KVKK ve profil bilgisi korunur).
- **Ekran görüntüsü (Screenshot) koruması:** TOTP token 30 saniyede bir değişir; geçmiş bir QR ekran görüntüsü taratıldığında sistem anında reddeder.

---

### 3.2. Masa Durum Makinesi, Masa Taşıma ve Alt Harcama Limiti

```mermaid
stateDiagram-v2
    [*] --> BOS : Masa Oluşturuldu
    BOS --> REZERVE : Rezervasyon Atandı
    REZERVE --> BOS : Rezervasyon İptal / No-Show
    REZERVE --> DOLU : Müşteri QR Girişi / Oturum Açıldı
    BOS --> DOLU : Müşteri QR Girişi / Manuel Oturum Açıldı
    DOLU --> DOLU : Yeni Müşteri Eklendi / Sipariş / Masa Taşıma
    DOLU --> BOS : Hesap Kapandı (Borç=0) ve Tüm Misafirler Çıktı
```

**Masa Taşıma (Atomik SQL Transaction):**
- Örnek: Müşteriler `Plaj Şezlong 14`'ten `Restoran Masa 5`'e geçmek istiyor.
- Sistem tek bir PostgreSQL transaction içinde her iki masayı `SELECT ... FOR UPDATE` ile kilitler:
  1. Hedef masa `BOŞ` ise (veya kullanıcı onaylı birleştirme yapılıyorsa), aktif oturumu (`table_session`), bağlı tüm müşteri ziyaretlerini (`visits`) ve açık adisyon kalemlerini hedef masaya taşır.
  2. Eski masa `BOŞ`, yeni masa `DOLU` olur.
  3. Eğer eski bölgede/masada alt harcama limiti varsa, taşınan masanın limiti ile nasıl birleşeceği kuralı açıkça uygulanır (varsayılan: iki bölgeden **yüksek olan limit** korunur, Yönetici gerekçeyle düzenleyebilir).
- **Alt Harcama Limiti (Minimum Spend) Hesabı:**
  - Bölge veya masa bazında opsiyonel tanımlanır (`yok`, `masa başı sabit tutar`, `kişi başı tutar`).
  - Ödeme/hesap kapatma ekranında `fiili_harcama < alt_limit` ise sistem otomatik olarak `Harcama Limiti Farkı = alt_limit - fiili_harcama` satırını adisyona ekler. Bu farkı muaf tutma (silme) yetkisi sadece **Yönetici PIN**'indedir.

---

### 3.3. Sipariş, Garson Onayı, Hibrit KDS ve Güvenilir Termal Yazdırma

```mermaid
flowchart LR
    CustOrder["Müşteri Uygulaması Siparişi"] -->|PENDING_APPROVAL| WaiterQueue["Garson Onay Kuyruğu"]
    WaiterOrder["Garson / Adisyon Siparişi"] -->|CONFIRMED| OrderTx
    WaiterQueue -->|Garson Onaylar| OrderTx["Atomik SQL Transaction"]
    WaiterQueue -->|Garson Reddeder + Neden| CustNotify["Müşteriye Bildirim"]

    subgraph OrderTx["Tek SQL Transaction (Kayıpsız Garantili)"]
        SaveItems["order_items Kayıt (İstasyon Bazlı)"]
        OutboxPrint["print_jobs Outbox Kayıtları (Mutfak/Bar/Nargile)"]
        OutboxEvent["Akış / WebSocket Olayı"]
    end

    OutboxPrint -->|WSS Push + Polling Yedeği| Bridge["Lokal Print Bridge"]
    Bridge -->|ESC/POS TCP| Printer["İstasyon Termal Yazıcı"]
    Bridge -->|ACK: PRINTED| APIAck["Durum = PRINTED"]
    OutboxEvent -->|WSS| KDS["Mutfak Ekranı (KDS)"]
    KDS -->|Hazırlanıyor → Hazır| WaiterAlert["Garsona 'Sipariş Hazır' Bildirimi"]
```

**Kritik Güvenilirlik Korumaları:**
- **Yazıcı Çevrimdışı / Kağıt Bitti Senaryosu:** `print_jobs` tablosundaki bir iş 10 saniye içinde `PRINTED` onayı (ACK) almazsa:
  1. Print Bridge 3 kez otomatik yeniden dener.
  2. Başarısız olursa iş `FAILED` durumuna geçer; Kasa ve Yönetici ekranlarında **kırmızı sesli uyarı** çıkar ("Bar Yazıcısı Yanıt Vermiyor — Masa 12 Fişi Basılamadı"), tek tıkla **"Tekrar Yazdır"** veya **"Yedek Yazıcıya Yönlendir"** sunulur.
  3. Aynı anda KDS ekranında sipariş zaten görünür olduğu için mutfak/bar akışı kilitlenmez.
- **İptal / İkram / Manuel İndirim Kuralı:**
  - `PENDING_APPROVAL` (henüz onaylanmamış müşteri siparişi) veya taslak sepeti garson doğrudan silebilir.
  - `CONFIRMED` olduktan (mutfağa/yazıcıya düştükten) sonra herhangi bir kalemin **iptali (`VOID`)**, **ikramı (`COMP`)** veya adisyona **manuel indirim** uygulanması için **Yönetici 4–6 haneli PIN girişi + zorunlu neden seçimi** şarttır. İptal edilen kalem için mutfak/bar yazıcısından otomatik büyük puntolu **`*** İPTAL FİŞİ ***`** çıkar!

---

## 4. Modül Bazlı Detaylı Kapsam

### A. Öncelik 1 — İlk Oturulacak 4 Çekirdek Modül

#### 1. Giriş / Çıkış (`check-in-out`)
- İşletmeye özel sabit giriş QR kodu oluşturma ve baskıya hazır PDF afiş indirme.
- Müşteri hızlı kayıt/giriş akışı: Telefon + SMS OTP + Ad-Soyad + KVKK açık rıza kaydı (zaman damgası + metin versiyonu ile saklanır).
- Offline çalışabilen 30 saniyelik TOTP dinamik müşteri QR kodu.
- Görevli/Garson QR okuma ekranı: Masa seçerek giriş yapma, mevcut dolu masaya ek misafir bağlama, **Manuel Misafir Girişi** oluşturma.
- Çıkış akışı: QR okutma → Sıkı Hesap Kilidi kontrolü → Kalan borç varsa engelleme → Yönetici PIN + gerekçeli Zorla Çıkış.
- Anlık mekan içi kişi sayısı ve aktif ziyaret listesi.

#### 2. Masalar (`tables`)
- Bölge/Alan yönetimi (`Plaj / Şezlong`, `Loca`, `Restoran`, `Bar` — işletme kendi bölgelerini ekleyebilir).
- Masa/Şezlong/Loca ekleme, düzenleme, kapasite, opsiyonel alt harcama limiti (`masa başı` veya `kişi başı`), sıralama ve soft-delete (geçmiş adisyonlar asla bozulmaz).
- Anlık durum takibi: `Boş`, `Dolu` (içerideki kişi sayısı, oturma süresi, güncel hesap tutarı özetiyle), `Rezerve`.
- **Masa Taşıma:** Aktif tüm müşterileri ve açık adisyonu başka bir masaya/bölgeye tek işlemde taşıma.

#### 3. Menü (`menu`)
- Hiyerarşik kategori yönetimi (sıralama, aktif/pasif, opsiyonel saat aralığı — ör. Kahvaltı 09:00–13:00).
- Ürün kartları: TR/EN ad ve açıklama, fotoğraf (optimize WebP/CDN), satış fiyatı (`NUMERIC(12,2)`), KDV oranı (`%1`, `%10`, `%20`), bağlı **Hazırlık İstasyonu** (`Mutfak`, `Sıcak`, `Soğuk`, `Bar`, `Nargile`).
- **Seçenek & Ekstra Grupları (Modifiers):** Zorunlu/opsiyonel, tek/çoklu seçim, min/max adet, fiyat farkı (ör. Pişme Derecesi: Az/Orta/Çok +0 TL; Ekstra Malzeme: Trüf +120 TL; Çıkarılacak: Soğansız).
- **Tek Tıkla "Tükendi" (86'ing):** Ürün anında satışa kapanır; müşteri ve garson ekranlarında gri/pasif olur, aktif menü yapısı silinmez.

#### 4. Envanter (`inventory`)
- Malzeme kategorileri (Et/Balık, Sebze/Meyve, İçecek/Alkol, Kuru Gıda, Sarf Malzeme vb.).
- Malzeme tanımları: Temel takip birimi (`gram`, `ml`, `adet`) + alım/gösterim birimi dönüşümü (ör. `1 koli = 24 adet`, `1 kg = 1000 gr`), kritik stok alt eşiği, opsiyonel son/ortalama alış birim maliyeti.
- **Hareket Defteri (Append-Only Ledger):** Güncel stok doğrudan elle ezilmez; her değişiklik bir hareket kaydıyla yapılır:
  - `PURCHASE_IN` (Mal Alımı / Tedarik girişi + irsaliye/not + birim maliyet)
  - `MANUAL_OUT` (Manuel çıkış / mutfak transferi)
  - `WASTE` (Fire / Bozulma / Kırılma + neden)
  - `STOCKTAKE_ADJUST` (Sayım düzeltme farkı)
  - *(Geleceğe hazır)* `ORDER_DEDUCT` (Siparişten otomatik düşüm)
- Kritik stok altındaki ürünlerin anlık uyarı listesi.
- **Geleceğe Hazır Reçete Altyapısı:** Veritabanında `menu_item_ingredients` tablosu baştan oluşturulur (otomatik düşüm bayrağı varsayılan kapalıdır).

---

### B. Öncelik 2 — Operasyon, Adisyon ve Yönetim Modülleri

| Modül | Temel Yetenekler ve Kilit Kurallar |
| :--- | :--- |
| **Adisyon & Ödeme (`billing`)** | Masa bazlı açık adisyon; ürün bazlı veya tutar bazlı **parçalı ödeme (Alman usulü)**; harici POS/ÖKC tahsilat kaydı (`Nakit`, `Kredi Kartı / POS`, `Havale/Diğer`); alt harcama limiti farkı hesabı; kasa bilgi fişi basımı; **İşletme Günü** (ör. 06:00–05:59) ve **Gün Sonu Kasa Mutabakatı (Z Özeti)**. |
| **Siparişler & Mutfak KDS (`orders`)** | Müşteri siparişleri için **Garson Onay Kuyruğu**; onaylanan siparişlerin istasyon bazlı (Mutfak/Bar/Nargile) bölünmesi; kalem bazlı durum akışı (`Yeni → Hazırlanıyor → Hazır → Servis Edildi / İptal`); KDS "Hazır" bildirimleri; Yönetici PIN onaylı iptal/ikram + otomatik İptal Fişi. |
| **Çağrılar (`calls`)** | Müşteri uygulamasından tek tıkla **`Garson Çağır`** veya **`Hesap İste`**; masa, bölge ve geçen bekleme süresi gösterimi; garsonun tek tıkla "Üstlendim / Tamamlandı" kapatması; bekleme eşiği aşımında (ör. >3 dk) renk/ses uyarısı. |
| **Akış (`feed`)** | Restoranda gerçekleşen tüm olayların canlı kronolojik akışı (Giriş, Çıkış, Yeni Sipariş, Hazır, Ödeme, Çağrı). **Anomali vurguları:** İptaller, ikramlar, zorla çıkışlar ve başarısız yazıcı işleri kırmızı/turuncu etiketle öne çıkar ve filtrelenebilir. |
| **Personeller & Roller (`staff`)** | Personel ekleme/işten çıkarma (soft-deactivate); 3 ana rol (`Yönetici`, `Garson`, `Mutfak`) + ince yetki anahtarları (ör. Kapı QR, Kasa Tahsilat, Stok Girişi); ortak cihazlar için 4–6 haneli şifreli **PIN**; performans raporu (bakılan masa sayısı, alınan/servis edilen ürün adedi, ortalama çağrı yanıt süresi, ciro katkısı). |
| **Kampanyalar (`campaigns`)** | Aktif/pasif edilebilen kurallar: **% veya TL İndirim**, **X Al Y Öde** (ör. 1 Alana 1 Bedava), **Happy Hour** (gün & saat aralığına bağlı otomatik indirim). Belirli kategori, ürün veya minimum sepet tutarına bağlanabilir; çakışma önceliği tanımlıdır. |
| **Müşteriler (`customers`)** | İki net sekme: **(1) Şu An Mekanda Olanlar** (oturduğu masa, giriş saati, mevcut harcama) ve **(2) Tüm Kayıtlı Müşteriler** (toplam ziyaret sayısı, toplam harcama, son geliş tarihi, arama/filtre). Tamamen işletmeye özel izole. |
| **Kurulum (`setup`)** | Yeni mekanı 15–20 dakikada canlıya hazırlayan adım adım sihirbaz: 1. İşletme & İşletme Günü Ayarları → 2. Bölgeler & Masalar → 3. Hazırlık İstasyonları & Print Bridge Eşleştirme (Test Fişi) → 4. Menü Girişi → 5. Personel & PIN → 6. Giriş QR Afişi İndir. |
| **Şubeler (`branches`)** | Faz 1'de her işletmenin varsayılan 1 şubesi otomatik oluşturulur ve tüm tablolar `branch_id` taşır. Çoklu şube yönetim ve raporlama ekranı Faz 2'de eklenir. |

---

## 5. PostgreSQL İlişkisel Veri Modeli

### 5.1. Varlık-İlişki Diyagramı (ER Diagram)

```mermaid
erDiagram
    tenants ||--o{ branches : "has"
    branches ||--o{ users : "employs"
    branches ||--o{ zones : "contains"
    zones ||--o{ dining_tables : "has"
    branches ||--o{ prep_stations : "has"
    prep_stations ||--o{ printers : "routes_to"

    tenants ||--o{ customers : "owns_isolated"
    branches ||--o{ business_days : "opens"
    dining_tables ||--o{ table_sessions : "hosts"
    business_days ||--o{ table_sessions : "groups"
    table_sessions ||--o{ customer_visits : "contains_guests"
    customers ||--o{ customer_visits : "attends"

    branches ||--o{ menu_categories : "defines"
    menu_categories ||--o{ menu_items : "groups"
    prep_stations ||--o{ menu_items : "prepares"
    menu_items ||--o{ modifier_groups : "customizes"
    modifier_groups ||--o{ modifier_options : "offers"

    branches ||--o{ inventory_categories : "defines"
    inventory_categories ||--o{ inventory_items : "groups"
    inventory_items ||--o{ inventory_movements : "ledger"
    menu_items ||--o{ menu_item_ingredients : "future_recipe"
    inventory_items ||--o{ menu_item_ingredients : "used_in"

    table_sessions ||--o{ orders : "places"
    orders ||--o{ order_items : "contains"
    menu_items ||--o{ order_items : "references"
    orders ||--o{ print_jobs : "emits_outbox"

    table_sessions ||--o{ payments : "settles"
    table_sessions ||--o{ service_calls : "triggers"
    branches ||--o{ campaigns : "runs"
    branches ||--o{ audit_events : "logs"
```

### 5.2. Veritabanı Mühendislik Kuralları (Sıfır Hata Standartları)

1. **Para Birimi ve Hassasiyet:** Hiçbir fiyat, tutar, KDV veya indirim alanı `FLOAT`/`DOUBLE` olamaz. Tüm parasal sütunlar **`NUMERIC(12, 2)`** (veya kuruş cinsinden `BIGINT`), stok miktarları **`NUMERIC(14, 3)`** (gram/ml hassasiyeti) olarak tutulur.
2. **Anlık Fiyat Dondurma (Price Snapshotting):** `order_items` tablosu ürünün sipariş anındaki adını (`item_name_snapshot`), birim fiyatını (`unit_price_snapshot`), KDV oranını (`vat_rate_snapshot`) ve seçilen ekstralarını (`modifiers_snapshot` JSONB) kopyalar. Menüde yarın fiyat değişse bile geçmiş veya açık adisyonlar bozulmaz.
3. **Sert Silme Yasağı (Soft Delete):** `dining_tables`, `menu_items`, `users`, `inventory_items`, `customers` tablolarında `deleted_at` (veya `is_active`) kullanılır; geçmiş finansal/operasyonel verilerle bağlı kayıtlar asla `DELETE` edilmez.
4. **Eşzamanlılık ve Çift Kayıt Koruması:**
   - Kritik yazma tablolarında (`orders`, `payments`, `customer_visits`, `inventory_movements`, `service_calls`) `(tenant_id, idempotency_key)` üzerinde **`UNIQUE` kısıtı** bulunur.
   - `table_sessions` ve `dining_tables` tablolarında iyimser kilitleme için `version INT NOT NULL DEFAULT 1` sütunu + kritik finansal kapanış/taşıma transaction'larında `SELECT ... FOR UPDATE` satır kilidi kullanılır.
   - Aynı masada aynı anda en fazla **1 aktif oturum** olmasını garanti etmek için **PostgreSQL Partial Unique Index** konur:
     `CREATE UNIQUE INDEX uq_active_session_per_table ON table_sessions (table_id) WHERE status = 'OPEN';`
5. **Değiştirilemez Defterler (Append-Only):** `inventory_movements`, `payments` ve `audit_events` tablolarında kayıt güncellenmez; düzeltmeler ters kayıtla (ör. iade veya sayım düzeltme satırı) yapılır.
6. **Multi-Tenant + Çoklu Şube İndeksleri:** Tüm operasyonel tabloların birincil sorgu indeksleri `(tenant_id, branch_id, ...)` ön ekiyle başlar ve PostgreSQL RLS ile desteklenir.
7. **Çoklu Dil (TR/EN):** Menü kategorileri, ürünler ve seçenek gruplarında `name_i18n JSONB` (`{"tr": "Levrek Izgara", "en": "Grilled Sea Bass"}`) ve `description_i18n JSONB` kullanılır.

---

## 6. Sıfır Kesinti, Güvenlik ve Yüksek Yük Stratejisi

> [!CAUTION]
> Çeşme'de Cumartesi 14:00'te 150 masalı bir beach club'da sistemin 5 dakika bile durması, mutfak/bar kaosuna ve doğrudan ciddi ciro kaybına yol açar. Aşağıdaki 7 koruma katmanı "sonra ekleriz" değil, ilk koddan itibaren zorunludur.

1. **Çift Sipariş & Yarış Durumu (Race Condition) Koruması:**
   - İki garson aynı masayı aynı milisaniyede kapatmaya veya taşımaya çalışırsa `SELECT ... FOR UPDATE` + `version` kontrolü ikinci isteği temiz hata mesajıyla reddeder.
   - Garson zayıf sinyal altında "Siparişi Gönder"e 4 kez basarsa, aynı `idempotency_key` sayesinde SQL veritabanında sadece 1 sipariş ve yazıcıda sadece 1 fiş oluşur.
2. **Offline-Toleranslı Saha Çalışması (PWA):**
   - Garson/Kasa uygulaması açıldığında aktif menü, masa listesi ve personel PIN doğrulama özetini yerel önbelleğe alır.
   - İnternet 10–60 saniye koparsa üstte belirgin **"Bağlantı koptu — İşlemler kuyruğa alınıyor (2 bekliyor)"** şeridi çıkar; bağlantı dönünce kuyruk sırayla işlenir.
   - TOTP müşteri QR doğrulaması için sunucu bağlantısı gelene kadar garson cihazı QR'ı kuyruklayabilir; kasa tahsilatı ve Sıkı Hesap Kilidi çıkışı gibi finansal kesinlik gerektiren işlemler bağlantı teyidi ister.
3. **Yazıcı Dayanıklılığı (Print Bridge):**
   - Print Bridge sunucuya kesintisiz WSS ile bağlıdır ve her 15 saniyede heartbeat atar.
   - Köprü 30 saniye sessiz kalırsa kasa ve yönetici ekranında **"Yazıcı Köprüsü Çevrimdışı"** alarmı yanar.
   - Her fiş `print_jobs` tablosunda kalıcıdır; köprü/elektrik geri geldiğinde bekleyen fişler kaybolmadan (ancak süresi geçmiş bayat fişler için onay sorarak) işlenir.
4. **SMS OTP & KVKK Güvenliği:**
   - Telefon numarası ve IP bazlı Redis rate limiting (ör. aynı numaraya 60 sn bekleme, saatte max 5 SMS) ile SMS bütçesi saldırılara karşı korunur.
   - Müşteri telefon numaraları KVKK kapsamında şifreli yedeklerde tutulur, erişimler `audit_events` altında loglanır ve açık rıza metni versiyonu ile saklanır.
   - Yönetici/Personel PIN'leri veritabanında asla düz metin saklanmaz (`argon2` / `bcrypt` hash + brute-force kilidi).
5. **Sıfır Kesintili Güncelleme (Zero-Downtime Deploy & Migration):**
   - Veritabanı şema değişiklikleri her zaman **Expand-and-Contract** (geriye uyumlu) kuralıyla yapılır; canlı servis saatlerinde (10:00–02:00) riskli deploy yasağı uygulanır.
6. **Gözlemlenebilirlik ve Anında Alarm:**
   - Yapılandırılmış JSON loglama, API hata oranı / p95 gecikme / PostgreSQL bağlantı havuzu (PgBouncer) / Redis bellek / Print Bridge durumu için 7/24 otomatik alarm (Telegram/Slack/SMS).
   - Her API yanıtı `< 200ms` p95 hedefiyle indekslenir.
7. **Yedekleme ve Kurtarma Tatbikatı:**
   - Otomatik günlük tam yedek + sürekli WAL arşivleme (PITR). Canlıya çıkmadan önce staging ortamında gerçek bir "yedekten geri dönme" tatbikatı mutlaka yapılır.

---

## 7. 5 Aylık Teslimat Yol Haritası ve Kodlama Sohbeti Planı

Önümüzdeki 20 haftayı (5 ayı) önce **Öncelik 1 çekirdek modüllerini** kaya gibi oturtup sonra operasyon ve stres testlerine geçecek şekilde 4 faza bölüyoruz. Her faz, ayrı kodlama sohbetlerine temizce bölünmüştür:

| Dönem | Faz & Hedef | Açılacak Kodlama Sohbetleri (Sırayla) | Çıktı / Tamamlanma Kriteri |
| :--- | :--- | :--- | :--- |
| **1. Ay (Hafta 1–4)** | **Temel Omurga & Öncelik 1 (Bölüm 1)** | **Sohbet 1:** Monorepo, PostgreSQL/Prisma Şeması, Multi-Tenant RLS, Auth, Roller & PIN<br>**Sohbet 2:** Giriş/Çıkış (SMS OTP, Offline TOTP QR, Manuel Giriş) + Masalar (Bölgeler, 3 Durum, Masa Taşıma) | Kapıdan QR ile müşteri girişi yapılıp masaya oturtulabiliyor, masa taşınabiliyor; tüm SQL kilit testleri yeşil. |
| **2. Ay (Hafta 5–8)** | **Öncelik 1 Tamamlama (Bölüm 2)** | **Sohbet 3:** Menü Modülü (Kategoriler, Varyant/Ekstralar, İstasyonlar, Tükendi, KDV, TR/EN)<br>**Sohbet 4:** Envanter Modülü (Hareket Defteri/Ledger, Birim Dönüşüm, Kritik Stok, Maliyet, Reçete Şeması) | İşletme Admin Paneli'nin 4 çekirdek modülü uçtan uca çalışır, test kapsamlı ve verisi tutarlı. |
| **3. Ay (Hafta 9–12)** | **Adisyon, Mutfak KDS & Print Bridge** | **Sohbet 5:** Adisyon & Sipariş Motoru (Masa Hesabı, Parçalı Ödeme, Alt Harcama Limiti, Yönetici PIN İptal/İkram)<br>**Sohbet 6:** Hibrit Mutfak KDS + Lokal Print Bridge (ESC/POS) + WebSocket Gerçek Zamanlı Senkron + Offline PWA Kuyruğu | Masa açılıp sipariş veriliyor, gerçek termal yazıcıdan istasyon fişi çıkıyor, KDS'den "Hazır" gidiyor, hesap ödenip Sıkı Hesap Kilidi ile çıkış yapılıyor. |
| **4. Ay (Hafta 13–16)** | **Müşteri Web App & Kalan Modüller** | **Sohbet 7:** Müşteri PWA (Giriş QR, Dijital Menü TR/EN, Canlı Hesap, Garson Onaylı Sipariş, Çağrılar)<br>**Sohbet 8:** Akış, Personel Performansı, Kampanyalar, Müşteriler (Mekanda / Tümü), Gün Sonu Z Mutabakatı, Kurulum Sihirbazı | 3 web uygulamasının tamamı ve tüm 12 admin modülü (Şubeler Faz 2 hariç) uçtan uca entegre. |
| **5. Ay (Hafta 17–20)** | **Sertleştirme, Yük/Kaos Testi & Pilot** | **Sohbet 9:** Türkiye Prod Altyapısı, HA PostgreSQL, CI/CD, Monitoring, k6 Yük Testi & Kaos Testleri<br>**Hafta 18–20:** Gerçek bir mekanda **Gölge Mod (Shadow Pilot)** saha testi ve son düzeltmeler | Pik saat yük testi (eşzamanlı 500+ aktif masa / 2000+ müşteri), internet/yazıcı kopma testleri ve gerçek saha pilotu hatasız geçildi. |

---

## 8. Doğrulama ve Test Stratejisi (Verification Plan)

Kodlama aşamasına geçildiğinde her modül şu 4 doğrulama katmanından geçmeden "tamamlandı" sayılmayacaktır:

### 1. Otomatik Birim ve SQL Transaction Testleri
- Tüm para/KDV/kampanya/alt harcama limiti hesaplamaları için birim testleri (`Vitest`/`Jest`).
- Gerçek PostgreSQL test container'ı üzerinde eşzamanlılık testleri: aynı masaya paralel QR girişi, aynı adisyona paralel ödeme, çift `idempotency_key` gönderimi, tenant izolasyon (RLS) sızıntı testi, Sıkı Hesap Kilidi ve Yönetici PIN zorla çıkış doğrulaması.

### 2. Uçtan Uca (E2E) Operasyon Senaryoları (`Playwright`)
- Tam yaşam döngüsü testi: *Müşteri SMS girişi → Dinamik QR → Garson taratıp masaya oturtma → Müşteri siparişi → Garson onayı → KDS & Print Job oluşumu → Masa taşıma → Parçalı ödeme + Alt harcama limiti kontrolü → Çıkış QR onayı → Gün Sonu Z Özeti mutabakatı*.

### 3. Yük ve Stres Testi (`k6`)
- Çeşme Cumartesi 14:00 zirvesi simülasyonu: Aynı anda 10 farklı beach club (toplam 1.000+ masa, 3.000+ aktif müşteri, saniyede yüksek sipariş/QR/çağrı trafiği) altında API p95 yanıt süresi `< 200ms`, sıfır veri kaybı ve sıfır deadlock doğrulaması.

### 4. Saha Kaos Testleri (Manuel + Otomatik)
- Garson cihazının internetini 45 saniye kesip sipariş oluşturma → internet gelince tek seferde (çiftsiz) senkronizasyon doğrulaması.
- Termal yazıcının ağ kablosunu çekip sipariş geçme → 10 sn içinde kasa uyarısı ve kablo takılınca tek tıkla yeniden yazdırma doğrulaması.
- Müşteri telefonunu Uçak Modu'na alıp offline TOTP QR üretme → garson cihazından başarıyla okutma doğrulaması.
- Eski QR ekran görüntüsünü okutma → anında reddedilme doğrulaması.

---

## 9. Sonraki Adımlar ve Onay Gerektiren Noktalar

> [!NOTE]
> Bu doküman onaylandığında kodlama başlamadan önce bir sonraki tasarım turumuzda **Arayüz (UI/UX) ve Ekran Akışlarını** (yalın, yüksek tempolu, kafa karıştırmayan ekran düzeni ve bileşen haritası) kararlaştıracağız.

Lütfen bu planı inceleyip özellikle şu 3 noktada geri bildirim ver:
1. **Eksik veya değiştirmek istediğin bir iş kuralı** var mı? (Örn. Sıkı Hesap Kilidi, Alt Harcama Limiti, Masa Taşıma, Garson Onaylı Müşteri Siparişi veya Gün Sonu Z Özeti.)
2. **5 aylık faz ve sohbet sıralaması** senin çalışma tempona ve önceliklerine (Giriş/Çıkış → Masalar → Menü → Envanter → Adisyon/KDS → Müşteri/Kalan Modüller) tam uyuyor mu?
3. Bu planı onayladıktan sonra bir sonraki adım olarak **Arayüz (UI/UX) tasarımına** mı geçelim, yoksa Öncelik 1 modüllerinden (ör. Giriş/Çıkış veya Masalar) birinin ekran/iş akışını daha derin mi açalım?
