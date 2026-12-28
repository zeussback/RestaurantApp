# Modül 1 Teknik ve Fonksiyonel Şartname: Giriş / Çıkış (`check-in-out`)

> [!IMPORTANT]
> Bu şartname, [ARCHITECTURE.md](../ARCHITECTURE.md) üzerindeki kilitli kararlara dayanarak **Modül 1: Giriş/Çıkış**'ın kodlama sohbetlerinde sıfır belirsizlikle geliştirilmesi için hazırlanmıştır. UI görsel tasarımı bu dokümanın dışındadır; burada veri modeli, iş kuralları, güvenlik protokolü, API sözleşmesi ve saha uç durumları kesinleştirilmiştir.

---

## 1. Kilitlenen Modül Kararları

| Kural | Kilitlenen Davranış |
| :--- | :--- |
| **Giriş QR Akışı** | İşletmeye özel sabit giriş QR'ı → `/m/<tenant-slug>` → Ad-Soyad + Uluslararası Telefon (`E.164`) + SMS OTP + KVKK onayı → Cihazda offline çalışabilen 30 sn'lik TOTP Dinamik Müşteri QR'ı. |
| **Tarayıcı Modu** | **Tek Akıllı Tarayıcı:** Görevli tek bir "QR Tara" ekranı kullanır. Müşteri içeride değilse otomatik *Giriş / Masaya Oturt*, zaten bir masadaysa otomatik *Masa & Borç Durumu + Çıkış Yap* açılır. |
| **Masaya Yerleştirme** | **Sadece Tek Adım (Direkt Masa):** Ara "Lobi / Masa Bekliyor" durumu yoktur. Giriş QR'ı okutulduğu anda mutlaka bir masa/şezlong/loca seçilir. |
| **Grup & Aile Girişi** | **Karma Model:** Her kişi kendi QR'ını okutabilir VEYA 1 kişinin QR'ı okutulup tek tıkla `+N Refakatçi` eklenebilir. Refakatçiler sonradan isterse kendi QR'ıyla aynı masaya katılabilir (refakatçi sayısından düşülerek). |
| **Telefonsuz İstisna** | **Manuel Misafir Girişi:** Şarjı bitik, telefonsuz veya çocuk misafirler için görevli ad/etiket + kişi sayısı ile QR'sız kayıt açabilir. |
| **Çıkış & Sıkı Hesap Kilidi** | **Kesin Kapı Çıkış QR'ı Zorunlu:** Hesap ödense bile masa, müşterilerin çıkış QR'ı kapıda/çıkışta okutulana kadar `DOLU` kalır (üzerinde `"Ödendi — Çıkış Bekliyor"` rozeti ile). Kalan borç `> 0` ise QR çıkışı kesin olarak engellenir; tek istisna **Yönetici PIN + Zorunlu Gerekçe** ile yapılan `Zorla Çıkış`tır. |
| **Kapı İstihbaratı** | Görevli QR'ı okuttuğu anda müşterinin bu işletmedeki geçmiş geliş sayısı ile varsa `VIP` veya `KARA LİSTE / DİKKAT` etiketi ve notu ekranda görünür. |

---

## 2. Offline TOTP Dinamik QR Protokolü

Plajda müşterinin kendi mobil interneti çekmese dahi ekran görüntüsü korumalı dinamik QR üretilebilmesi için **RFC 6238 (HMAC-SHA1 / SHA256 TOTP)** standardı kullanılır:

1. **Secret Oluşturma:** Müşteri SMS OTP ile ilk kez doğrulandığında sunucu 20 byte'lık kriptografik rastgele `totp_secret` üretir; veritabanında AES-256-GCM ile şifreli (`totp_secret_enc`) saklar ve TLS üzerinden müşteri PWA'sına gönderir (PWA bunu `IndexedDB` içinde saklar).
2. **Saat Senkronizasyonu (Clock Skew):** Müşteri PWA açıldığında (internet varken) `GET /api/v1/system/time` çağrısı ile `serverTimeOffsetMs = serverNow - Date.now()` hesaplar ve yerel saklar; böylece telefon saati yanlış olan misafirlerde bile TOTP tam doğru üretilir.
3. **Sıkıştırılmış QR Payload Formatı:** Güneş altında kameranın `< 200ms` hızda okuyabilmesi için düşük yoğunluklu (QR Version 2–3) kısa format kullanılır:
   ```text
   AGY1:<tenant_short_code>:<customer_public_id>:<6_digit_totp>
   ```
   *Örnek:* `AGY1:MOMO:c_9f8a2k1p:482913` (~30 karakter).
4. **Yenileme & Doğrulama Penceresi:**
   - QR her **30 saniyede** bir yenilenir (müşteri ekranında geri sayım çubuğu görünür).
   - Sunucu tarama anında `t-1`, `t` ve `t+1` pencerelerini kabul eder (toplam ~90 sn tolerans, ağ/saat gecikmesi için güvenli; eski ekran görüntüleri anında reddedilir).
   - **Replay (Tekrar Kullanım) Koruması:** Aynı `(customer_id, totp_step)` ile başarılı bir giriş/çıkış işlemi yapıldığında bu adım Redis'te 120 saniye `used` işaretlenir; saniyeler içinde yanlışlıkla çift taratma yapılsa bile ikinci kez tetiklenmez.
5. **Cihaz Değişikliği / Çıkış:** Müşteri yeni bir telefondan SMS OTP ile giriş yaptığında yeni `totp_secret` döndürülür (veya eski cihazın oturumu iptal edilip secret rotasyonu yapılır).

---

## 3. PostgreSQL Veri Modeli (Modül 1 Tabloları)

> [!NOTE]
> Tüm tablolarda `tenant_id` zorunludur ve PostgreSQL **Row-Level Security (RLS)** ile korunur. Parasal değerler `NUMERIC(12,2)`, zaman damgaları `TIMESTAMPTZ` olarak tutulur.

### 3.1. `customers` (İşletmeye Özel İzole Müşteri Profili)

| Sütun | Tip & Kısıt | Açıklama |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | Dahili kimlik |
| `public_id` | `VARCHAR(16) NOT NULL` | QR payload'ında kullanılan kısa kimlik (ör. `c_9f8a2k1p`) |
| `tenant_id` | `UUID NOT NULL REFERENCES tenants(id)` | Katı işletme izolasyonu |
| `phone_e164` | `VARCHAR(20) NOT NULL` | Normalize uluslararası telefon (`+905321234567`, `+447...`) |
| `full_name` | `VARCHAR(120) NOT NULL` | Müşteri Ad-Soyad |
| `totp_secret_enc` | `TEXT NOT NULL` | AES-256-GCM şifreli TOTP gizli anahtarı |
| `kvkk_accepted_at` | `TIMESTAMPTZ NOT NULL` | KVKK açık rıza zaman damgası |
| `kvkk_version` | `VARCHAR(20) NOT NULL` | Onaylanan KVKK metni sürümü (ör. `v1.0`) |
| `kvkk_ip` | `INET` | Rıza anındaki IP kaydı |
| `flag` | `ENUM('NONE','VIP','BLACKLIST') DEFAULT 'NONE'` | Kapı taramasında görünecek müşteri etiketi |
| `flag_note` | `VARCHAR(255)` | İşletme içi not (ör. "Loca 4 müdavimi" veya "Ödemesiz ayrıldı") |
| `total_visits` | `INT NOT NULL DEFAULT 0` | Hızlı kapı gösterimi için denormalize ziyaret sayacı |
| `last_visit_at` | `TIMESTAMPTZ` | Son giriş zamanı |
| `created_at` / `updated_at` / `deleted_at` | `TIMESTAMPTZ` | Soft-delete destekli denetim tarihleri |

- **Kritik Kısıtlar:**
  - `UNIQUE (tenant_id, phone_e164) WHERE deleted_at IS NULL`
  - `UNIQUE (tenant_id, public_id)`

### 3.2. `customer_visits` (Her Bir Giriş / Çıkış Kaydı)

| Sütun | Tip & Kısıt | Açıklama |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | Ziyaret kaydı kimliği |
| `tenant_id` | `UUID NOT NULL` | İşletme kimliği |
| `branch_id` | `UUID NOT NULL REFERENCES branches(id)` | Şube kimliği |
| `business_day_id` | `UUID NOT NULL REFERENCES business_days(id)` | Bağlı işletme günü (ör. 06:00–05:59) |
| `table_session_id` | `UUID NOT NULL REFERENCES table_sessions(id)` | Oturulan aktif masa oturumu |
| `customer_id` | `UUID NULL REFERENCES customers(id)` | QR'lı müşteri ise dolu, `MANUAL` girişte `NULL` |
| `entry_type` | `ENUM('QR','MANUAL') NOT NULL` | QR tarama mı, Manuel Misafir Girişi mi |
| `manual_guest_label` | `VARCHAR(120) NULL` | Manuel girişte isim/etiket (ör. "Ahmet Bey Çocuğu") |
| `companion_count` | `INT NOT NULL DEFAULT 0 CHECK (companion_count >= 0)` | Bu QR'a bağlı refakatçi sayısı (ör. `+3 Misafir`) |
| `status` | `ENUM('ACTIVE','CHECKED_OUT','FORCE_CLOSED') NOT NULL` | Ziyaretin anlık durumu |
| `checked_in_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | Giriş anı |
| `checked_in_by_user_id` | `UUID NOT NULL REFERENCES users(id)` | Girişi yapan görevli/garson (performans için) |
| `checked_out_at` | `TIMESTAMPTZ NULL` | Çıkış anı |
| `checked_out_by_user_id` | `UUID NULL REFERENCES users(id)` | Çıkışı yapan görevli veya Yönetici |
| `force_close_reason` | `VARCHAR(64) NULL` | Zorla çıkışta zorunlu neden kodu |
| `force_close_note` | `VARCHAR(255) NULL` | Zorla çıkış serbest açıklama |
| `idempotency_key` | `UUID NOT NULL` | Çift tarama/offline retry koruması |

- **Kritik İndeksler & Kurallar:**
  - **Aynı müşterinin aynı şubede aynı anda 2 aktif ziyareti olamaz:**
    ```sql
    CREATE UNIQUE INDEX uq_active_customer_visit
      ON customer_visits (branch_id, customer_id)
      WHERE status = 'ACTIVE' AND customer_id IS NOT NULL;
    ```
  - **Idempotency benzersizliği:** `UNIQUE (tenant_id, idempotency_key)`
  - **Mekandaki Aktif Müşteriler Sorgusu İndeksi:** `INDEX idx_visits_active_branch ON customer_visits (tenant_id, branch_id, status) WHERE status = 'ACTIVE'`

### 3.3. `table_sessions` ile Etkileşim (Özet Sözleşme)

Modül 1'in doğrudan oluşturduğu ve kapattığı `table_sessions` satırında şu alanlar zorunludur (tam detay Modül 2 ve Adisyon şartnamelerinde genişletilecektir):
- `status`: `'OPEN' | 'CLOSED'`
- `billing_status`: `'UNPAID' | 'PARTIALLY_PAID' | 'PAID'` *(Hesap sıfırlandığında `'PAID'` olur, ancak tüm `ACTIVE` ziyaretler çıkış QR'ı ile kapanana kadar `status = 'OPEN'` ve masa `DOLU` kalır!)*
- `billable_guest_count`: Oturum boyunca kişi başı alt harcama limiti hesabında baz alınan kişi sayısı (girişlerde artar; sadece Yönetici PIN ile azaltılabilir).
- `version`: Optimistic locking sayacı.
- **Partial Unique Index:** `UNIQUE (table_id) WHERE status = 'OPEN'` (aynı masada aynı anda 2 açık oturum imkansızdır).

---

## 4. API Sözleşmesi (NestJS REST + WebSocket Olayları)

### 4.1. Müşteri Tarafı (Public / Tenant-Scoped)

| Metot & Uç Nokta | İşlev | Önemli Kurallar & Korumalar |
| :--- | :--- | :--- |
| `GET /api/v1/public/venues/:tenantSlug` | Giriş QR açılış bilgisi | Mekan adı, logosu, aktif KVKK metni/versiyonu ve dil ayarını döner. |
| `GET /api/v1/system/time` | Sunucu zaman senkronu | `{ server_epoch_ms }` — Müşteri PWA offline TOTP saat kaymasını sıfırlar. |
| `POST /api/v1/public/venues/:tenantSlug/auth/request-otp` | SMS OTP gönderimi | `{ phone_e164 }`. Redis rate limit: aynı numara `60 sn` bekleme, saatte max `5`, IP başına saatte max `20`. Müşteri kayıtlı mı (`is_existing_customer`) bilgisini **sızdırmadan** OTP gönderir. |
| `POST /api/v1/public/venues/:tenantSlug/auth/verify-otp` | OTP doğrulama & Kayıt/Giriş | `{ phone_e164, otp_code, full_name?, kvkk_accepted?, kvkk_version? }`. Yeni müşteriyse `full_name` + `kvkk_accepted=true` zorunludur. Başarılıysa HTTP-only session cookie + şifreli/TLS üzerinden `totp_secret` + `qr_prefix` döner. |
| `GET /api/v1/customer/me/status` | Müşteri anlık durumu | Aktif bir masadaysa masa adı, bölge, güncel adisyon özeti ve çıkış durumu (`Ödeme Bekliyor` / `Ödendi — Çıkış QR'ını Gösterin`). |

### 4.2. Personel Tarafı (Auth + Rol/Yetki Guard + `X-Idempotency-Key`)

| Metot & Uç Nokta | İşlev | Yetki |
| :--- | :--- | :--- |
| `POST /api/v1/staff/checkin-out/scan-resolve` | **Akıllı QR Çözümleyici:** QR'ı doğrular ve `CHECK_IN` veya `CHECK_OUT` aksiyonunu tüm bağlamıyla döner. | `Yönetici`, `Garson` (Kapı/Masa yetkili) |
| `POST /api/v1/staff/checkin-out/check-in` | QR'lı müşteriyi (`+ companion_count`) seçilen masaya atomik olarak oturtur. | `Yönetici`, `Garson` (Kapı/Masa yetkili) |
| `POST /api/v1/staff/checkin-out/manual-guest` | Telefonsuz/şarjsız misafiri (`MANUAL`) seçilen masaya ekler. | `Yönetici`, `Garson` |
| `POST /api/v1/staff/checkin-out/check-out` | Çıkış QR'ı ile Sıkı Hesap Kilidi kontrolü yapar; borç `= 0` ise çıkışı onaylar (son ziyaretse oturumu kapatıp masayı `Boş` yapar). | `Yönetici`, `Garson` (Kapı/Kasa yetkili) |
| `POST /api/v1/staff/checkin-out/force-checkout` | **Yönetici PIN + Zorunlu Gerekçe** ile tek bir ziyareti veya tüm masayı zorla kapatır. | **Sadece `Yönetici` (PIN doğrulamalı)** |
| `GET /api/v1/staff/checkin-out/active` | Şu an mekanda aktif olan tüm girişlerin filtrelenebilir listesi (Bölge, Masa, Ödeme Durumu). | `Yönetici`, `Garson` |
| `GET /api/v1/staff/checkin-out/entrance-qr.pdf` | Mekan kapısına asılacak yüksek çözünürlüklü sabit Giriş QR afişini üretir. | `Yönetici` |

### 4.3. Standart Hata Kodları (Kodlamada Tutarlı UI Tepkisi İçin)

| HTTP | Hata Kodu | Ne Zaman Döner? |
| :--- | :--- | :--- |
| `400` | `QR_FORMAT_INVALID` | Tanınmayan veya bozuk QR okutuldu. |
| `403` | `QR_TENANT_MISMATCH` | Başka bir işletmenin müşteri QR'ı bu mekanda okutuldu. |
| `401` | `QR_EXPIRED_OR_SCREENSHOT` | TOTP penceresi geçmiş (ekran görüntüsü veya bozuk saat). |
| `409` | `QR_ALREADY_CONSUMED` | Aynı 30 sn penceresi içinde çift tarama engellendi. |
| `409` | `UNPAID_BALANCE_LOCK` | **Sıkı Hesap Kilidi:** Kalan borç veya alt harcama limiti farkı `> 0`. Response içinde `{ remaining_balance, min_spend_shortfall }` döner. |
| `409` | `TABLE_INACTIVE_OR_DELETED` | Seçilen masa pasife alınmış. |
| `429` | `OTP_RATE_LIMITED` | SMS gönderim limiti aşıldı (kalan bekleme süresi saniye cinsinden döner). |
| `403` | `MANAGER_PIN_INVALID` | Zorla çıkışta girilen Yönetici PIN hatalı (5 hatalı denemede 5 dk kilit). |

### 4.4. Gerçek Zamanlı WebSocket Olayları

- `checkin.created` → Masa haritası + Akış + Mekandaki Müşteriler listesi anında güncellenir.
- `checkout.completed` → Masa (`Ödendi` → `Boş` veya kalan kişi sayısı güncellenir) + Akış güncellenir.
- `checkout.force_closed` → Akış ekranında **kırmızı anomali kartı** olarak anında görünür.

---

## 5. Saha Uç Durum Matrisi (Edge Cases)

| # | Gerçek Hayat Senaryosu | Sistemin Kesin Davranışı |
| :--- | :--- | :--- |
| **1** | **4 kişilik ailede sadece baba QR okuttu (`+3 Refakatçi`). Çıkışta hesap ödendi.** | Kapıda babanın QR'ı okutulur. Ekranda `"Ahmet Yılmaz + 3 Refakatçi — ÖDENDİ"` görünür. Onaylanınca baba ve 3 refakatçisi birlikte kapanır; başka aktif kayıt yoksa masa `Boş` olur. |
| **2** | **Baba `+3 Refakatçi` ile girdi; 1 saat sonra eşi kendi telefonundan kayıt olup QR okuttu ve aynı masaya katıldı.** | Görevli eşini aynı masaya bağlarken sistem *"Bu masada Ahmet Yılmaz'a bağlı 3 refakatçi var; 1 refakatçi yerine mi bağlansın?"* sorar. Evet seçilirse babanın `companion_count` 3→2 düşer, eşinin kendi `QR` ziyareti oluşur — böylece kişi başı harcama limiti 5 kişi değil 4 kişi olarak doğru kalır! |
| **3** | **Masada 4 ayrı QR kayıtlı arkadaş var. 1 kişi saat 15:00'te erken ayrılmak istiyor, diğer 3'ü kalacak.** | Hesap henüz açık olduğundan normal çıkış QR'ı **Sıkı Hesap Kilidi** ile engellenir. Yönetici kendi PIN'i ve `EARLY_EXIT_PARTIAL_GROUP` gerekçesiyle **sadece o 1 kişinin** ziyaretini kapatır; masa ve açık adisyon kalan 3 kişiyle kesintisiz devam eder. |
| **4** | **Masada sadece 1 Manuel Misafir (telefonsuz) var ve hesap tamamen ödendi.** | Telefonu/QR'ı olmadığı için görevli masa detayındaki kişi kartından `"Manuel Çıkış Yap"` der. Sistem yine `remaining_balance == 0` kontrolünü uygular; borç sıfırsa kapatır ve masa `Boş` olur. |
| **5** | **Müşteri hesabı ödedi ama kapıda QR okutmadan arka kapıdan çıkıp gitti.** | Masa `DOLU (Ödendi — Çıkış Bekliyor)` görünür. Yönetici PIN + `LEFT_WITHOUT_SCAN` gerekçesiyle masayı kapatıp `Boş`'a alır (kayıt mavi/turuncu bilgilendirme olarak Akış'a düşer; borç zaten 0 olduğu için maddi kayıp yoktur). |
| **6** | **Müşteri hesabı ödemeden kaçtı (Walkout).** | Masa ödenmemiş görünür. Yönetici PIN + `WALKOUT_UNPAID` gerekçesiyle zorla kapatır → Akış'ta **kırmızı kritik alarm** ve Gün Sonu Z Özetinde "Ödenmemiş Zorla Kapatma" kalemi olarak raporlanır; isterse tek tıkla müşteriye `BLACKLIST` etiketi eklenir. |
| **7** | **`BLACKLIST` etiketli müşteri başka bir gün tekrar kapıya geldi.** | QR tarandığı anda ekran belirgin kırmızı/sarı uyarı şeridiyle `flag_note` sebebini gösterir. Görevli uyarılıp içeri alıp almama kararını verir; içeri alınırsa `audit_events` tablosuna kaydedilir. |
| **8** | **Müşteri telefonunun interneti plajda tamamen koptu (Uçak modu / 0 sinyal).** | Müşteri daha önce PWA'ya giriş yaptığı için cihazındaki TOTP secret ile 30 sn'de bir yenilenen QR üretmeye devam eder. Görevlinin telefonu bu QR'ı sorunsuz okutur ve sunucu doğrular. |
| **9** | **Aynı masaya iki garson aynı saniyede iki farklı grubu oturtmaya çalıştı.** | İlk istek `SELECT ... FOR UPDATE` ile masayı `DOLU` yapar. İkinci istek masanın `Boş` olmadığını görünce *"Bu masa az önce başka bir grup tarafından dolduruldu; mevcut masaya ek misafir olarak mı eklensin?"* uyarısı döner — yanlışlıkla iki yabancı grup tek hesaba karışmaz! |
| **10** | **Müşteri sabah 11:00'de girip 15:00'te çıktı, akşam 20:00'de akşam yemeğine tekrar geldi.** | Sabahki ziyaret `CHECKED_OUT` olduğu için partial unique index engel çıkarmaz; akşam yeni bir `customer_visits` satırı açılır ve `total_visits` 1 artar. |

---

## 6. Yetki Matrisi (Modül 1)

| Aksiyon | Yönetici | Garson (Standart) | Garson (+Kapı Yetkisi) | Mutfak | Müşteri |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Kendi QR'ını görüntüleme & kayıt | - | - | - | - | ✅ |
| QR Okutarak Masaya Oturtma (Giriş) | ✅ | ✅ | ✅ | ❌ | ❌ |
| Manuel Misafir Girişi | ✅ | ✅ | ✅ | ❌ | ❌ |
| QR Okutarak Normal Çıkış (Borç=0) | ✅ | ⚙️ *(Ayar)* | ✅ | ❌ | ❌ |
| Yönetici PIN ile Zorla Çıkış | ✅ | ❌ | ❌ | ❌ | ❌ |
| VIP / Kara Liste Etiketi Düzenleme | ✅ | ❌ | ❌ | ❌ | ❌ |
| Giriş QR Afişi (PDF) İndirme | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## 7. Doğrulama ve Kabul Kriterleri (Kodlama Sohbeti Test Listesi)

Bu modül kodlandığında aşağıdaki otomatik testlerin **tamamı geçmeden** tamamlandı sayılmayacaktır:

1. **TOTP Güvenlik Testleri:** Geçerli `t-1/t/t+1` pencere kabulü; 2 dakika eski QR ekran görüntüsünün `QR_EXPIRED_OR_SCREENSHOT` ile reddi; aynı pencerenin 2. kez kullanımının `QR_ALREADY_CONSUMED` ile reddi; farklı işletme QR'ının `QR_TENANT_MISMATCH` ile reddi.
2. **Eşzamanlılık (Concurrency) Testleri:** Gerçek PostgreSQL üzerinde aynı boş masaya paralel 2 farklı grup check-in yarışında ikinci grubun yanlışlıkla birleştirilmemesi; aynı `idempotency_key` ile 5 paralel istekte tek `customer_visits` kaydı oluşması.
3. **Sıkı Hesap Kilidi Testleri:** Kalan borç `0.01 TL` iken QR çıkışın `409 UNPAID_BALANCE_LOCK` dönmesi; alt harcama limiti eksikse engellenmesi; ödeme tam sıfırlandığında çıkış QR'ının onaylanması ve son kişi çıkınca masanın `AVAILABLE` olması.
4. **Refakatçi & Grup Testi:** `+3 Refakatçi` ile giren müşterinin çıkışında 4 kişinin tek taramada kapanması; 1 refakatçinin sonradan kendi QR'ıyla katıldığında `companion_count`'un otomatik düşmesi.
5. **Zorla Çıkış & Audit Testi:** Hatalı Yönetici PIN reddi (5 denemede kilit); doğru PIN + gerekçe ile tek kişinin erken çıkışında masanın açık kalması ve `audit_events` kaydının oluşması.
6. **Tenant İzolasyon (RLS) Testi:** İşletme A'nın token'ıyla İşletme B'nin `customers` veya `customer_visits` kayıtlarına hiçbir sorgudan erişilememesi.
