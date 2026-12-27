# Yol haritası ve uygulama durumu

Son güncelleme: 27.12.2026 · İşaretler: ✅ uygulandı · ⬜ uygulanmadı · ➖ gerek yok
"Uygulandı" denen hata düzeltmeleri production build üzerinde tarayıcıda denendi.

## Sizden beklenenler (27.12.2026)

Tamamladıkça kutuyu işaretleyin.

### Önce bunlar (yayına almak için)
- [ ] `seo-iyilestirme` dalındaki değişiklikleri commit'lemem için onay verin.
- [ ] Commit'ten sonra kendi terminalinizden `git push -u origin seo-iyilestirme` çalıştırın, GitHub'da pull request açıp `main`'e birleştirin.
- [ ] Araç sayfalarındaki yeni metinlere göz atın (`lib/i18n/locales/tr/content.json` ve `en/content.json`), özellikle PDF, görsel ve QR araçları.

### Bilgi ve karar bekleyenler
- [ ] İletişim sayfasında yayınlanacak e-posta adresi (Privacy, Terms, About, Contact sayfaları buna bağlı; AdSense için gerekli).
- [x] Güvenlik güncellemeleri yapıldı (PROJECT.md bölüm 17). Yayına alınması için commit ve birleştirme gerekiyor.
- [ ] HTTP Header Viewer ve REST Request Builder birçok sitede çalışmıyor (CORS). Sunucu tarafı bir ara katman mı yapılsın, böyle mi kalsın, yoksa kaldırılsın mı?
- [ ] IP Address Lookup kapalı: yeniden açılsın mı? (Ücretsiz servisin ticari kullanım koşulu uygun olmalı.)
- [ ] Base64 gibi araçlarda Türkçe sayfadaki "Encode / Decode" düğmeleri Türkçeleştirilsin mi?
- [ ] Sırada hangi diller eklensin?

### Yalnızca sizin yapabileceğiniz işler
- [ ] Google Search Console'da siteyi doğrulayıp `https://www.toolsetapp.com/sitemap.xml` gönderin. Bing Webmaster Tools için de aynısı.
- [ ] Birleştirdikten sonra bağlantı paylaşım görselini ve yapılandırılmış veriyi Google'ın Rich Results Test aracıyla deneyin.
- [ ] pagespeed.web.dev ile ana sayfayı ve bir araç sayfasını ölçüp sonucu paylaşın.
- [ ] Reklam zamanı geldiğinde: Cloudflare hesabında projeyi bağlayın, AdSense başvurusu yapın.

### Gerçek cihazda denenmesi gerekenler (ben yalnızca Chrome'da denedim)
- [ ] Gerçek bir iPhone HEIC fotoğrafı ve gerçek bir taranmış belge ile dönüştürme/OCR denemesi.
- [ ] Telefonda PDF Düzenleyici: parmakla imza, imza fotoğrafı yükleme, öğeyi sürükleme.
- [ ] Telefonda ana sayfadan dosya seçip araca geçme; Görselden PDF'e telefon fotoğrafı ekleme.
- [ ] Telefonda PDF birleştirme: sayfaları ok düğmeleriyle sıralama.
- [ ] QR üreticinin Wi-Fi ve kişi kartı kodlarını kamerayla okutma.
- [ ] Safari'de görsel araçları (WebP kaydedilebiliyor mu).
- [ ] Canlıda PDF sıkıştırma → "Sayfaları görsele çevir", mümkünse taranmış bir PDF ile.

## Aşamalar

| # | Aşama | Durum |
|---|---|---|
| 1 | Araçlardaki çalışma hataları | ✅ (dış servis / karar gerektiren 3 madde hariç) |
| 2 | Araçların çok dilli hale getirilmesi, İngilizce örnekler | ✅ 52 / 52 araç (IP Lookup kapalı, kapsam dışı) |
| 3 | Eksik 14 geliştirici aracı | ✅ (13 sayfa; SQL Beautifier, Formatter ile aynı sayfa) |
| 4 | Yasal sayfalar (Privacy, Terms, About, Contact) | ⬜ |
| 5 | Güvenlik güncellemeleri ve lint temizliği | ⬜ |
| 6 | SEO ve içerik (ayrıntı: bölüm 8) | ⬜ temel altyapı var |
| 7 | Cloudflare'e taşıma, ardından reklam | ⬜ |

## 1. Çalışma hataları

| Araç | Sorun | Durum |
|---|---|---|
| JWT Encoder | Bozuk imza | ✅ |
| JWT Encoder | HS384/HS512 yerine hep SHA-256 | ✅ |
| JSON Escape | Escape/unescape yapmıyordu | ✅ |
| Date Difference | Ters tarihlerde yanlış sonuç; varsayılan saat UTC'ye kayıyordu | ✅ |
| Timezone Converter | Kaynak saat dilimi yok sayılıyordu | ✅ |
| Unix Timestamp | Canlı mod yazılanı eziyordu; göreli süre birimsizdi | ✅ |
| Timestamp Generator | Saat dilimi Unix değerini değiştiriyordu | ✅ |
| Text Diff | Araya satır eklenince sonrası değişmiş görünüyordu | ✅ |
| Cron Parser | `*/0` donması, liste/aralık, gün VEYA haftanın günü | ✅ |
| Regex Replace / Generator | Boş eşleşmede donma | ✅ |
| Regex Replace | Metin HTML olarak basılıyordu; örnek yanlıştı | ✅ |
| CIDR / Subnet | `/0`, `/31`, `/32`, alt ağ sayısı, netmask doğrulama | ✅ |
| User Agent Parser | iPhone "macOS", Android "Linux" | ✅ |
| XML to JSON | Bozuk XML kabul ediliyordu; `rol` özel durumu | ✅ |
| JSON to XML | Kök dizide geçersiz XML | ✅ |
| CSS Minifier | `calc()` ve ` :hover` bozuluyordu | ✅ |
| DNS Lookup | "ALL" yalnızca A getiriyordu | ✅ |
| Sort Lines, Remove Duplicates, Subnet, Nano ID, cURL | Seçenek geç veya hiç uygulanmıyordu | ✅ |
| HTML Decode | Birçok entity çözülmüyordu | ✅ |
| Case Converter, Word/Character Counter | Latin/Türkçe dışı harfler bozuluyordu | ✅ |
| Reverse Text | Emoji bozuluyordu | ✅ |
| REST Builder | Geçersiz URL hatası yakalanmıyordu | ✅ |
| UUID Generator | Bilgi kutusu "kriptografik olmayan" diyordu (üretim güvenli) | ✅ |
| IP Lookup | `http://` API https sitede engellenir | ➖ araç geçici olarak kapatıldı (geri açmak için yeni API sağlayıcısı gerekir) |
| HTTP Header Viewer | CORS yüzünden çoğu siteyi okuyamaz | ⬜ sunucu tarafı proxy gerekir (Cloudflare aşaması) |
| REST Builder | CORS kısıtı | ⬜ aynı proxy |

## 2. Dil ve örnek veriler

| Grup | Araç | Metinler çeviri dosyasında | İngilizce örnek |
|---|---|---|---|
| JSON | JSON Formatter | ✅ | ✅ |
| JSON | JSON Minifier | ✅ | ✅ |
| JSON | JSON Validator | ✅ | ✅ |
| JSON | JSON Escape | ✅ | ✅ |
| JSON | YAML to JSON | ✅ | ✅ |
| JSON | JSON to YAML | ✅ | ✅ |
| JSON | JSON to XML | ✅ | ✅ |
| JSON | XML to JSON | ✅ | ✅ |
| JSON | JSON Diff Viewer | ✅ | ✅ |
| JSON | JSON Schema Validator | ✅ | ✅ |
| Encode | Base64 | ✅ | ✅ |
| Encode | URL Encode/Decode | ✅ | ✅ |
| Encode | HTML Encode/Decode | ✅ | ✅ |
| Encode | Unicode Encode/Decode | ✅ | ✅ |
| JWT | JWT Decoder | ✅ | ✅ |
| JWT | JWT Encoder | ✅ | ✅ |
| JWT | JWT Expiry Checker | ✅ | ✅ |
| Hash | MD5 | ✅ | ✅ |
| Hash | SHA-1 | ✅ | ✅ |
| Hash | SHA-256 | ✅ | ✅ |
| Hash | SHA-512 | ✅ | ✅ |
| Hash | Bcrypt | ✅ | ✅ |
| Hash | HMAC | ✅ | ✅ |
| Regex | Regex Tester | ✅ | ✅ |
| Regex | Regex Cheat Sheet | ✅ | ➖ |
| Regex | Regex Generator | ✅ | ✅ |
| Regex | Regex Replace Tester | ✅ | ✅ |
| Metin | Case Converter | ✅ | ✅ |
| Metin | Remove Duplicate Lines | ✅ | ✅ |
| Metin | Sort Lines | ✅ | ✅ |
| Metin | Reverse Text | ✅ | ✅ |
| Metin | Text Diff | ✅ | ✅ |
| Metin | Word Counter | ✅ | ✅ |
| Metin | Character Counter | ✅ | ✅ |
| Tarih/saat | Unix Timestamp | ✅ | ✅ |
| Tarih/saat | Timestamp Generator | ✅ | ✅ |
| Tarih/saat | Timezone Converter | ✅ | ✅ |
| Tarih/saat | Date Difference | ✅ | ✅ |
| Tarih/saat | Cron Parser | ✅ | ✅ |
| Tarih/saat | Cron Generator | ✅ | ✅ |
| API | HTTP Header Viewer | ✅ | ✅ |
| API | User Agent Parser | ✅ | ✅ |
| API | cURL Generator | ✅ | ✅ |
| API | REST Request Builder | ✅ | ✅ |
| API | HTTP Status Code Lookup | ✅ | ➖ |
| Ağ | IP Lookup (kapalı) | ➖ | ➖ |
| Ağ | CIDR Calculator | ✅ | ✅ |
| Ağ | Subnet Calculator | ✅ | ✅ |
| Ağ | DNS Lookup | ✅ | ✅ |
| Ağ | Port Number Reference | ✅ | ➖ |
| Diğer | UUID Generator | ✅ | ➖ |
| Diğer | Nano ID Generator | ✅ | ➖ |
| Diğer | CSS Minifier | ✅ | ✅ |

Tamamlandı (27.12.2026). Yeni araç eklerken metinler `components.json` içine yazılmalı.

## 3. Geliştirici araçları (tamamlandı, 27.12.2026)

| Araç | Adres | Durum |
|---|---|---|
| SQL Formatter / Beautifier | `/sql-formatter` | ✅ |
| SQL Minifier | `/sql-minifier` | ✅ |
| HTML Formatter | `/html-formatter` | ✅ |
| CSS Formatter | `/css-formatter` | ✅ |
| JS Formatter | `/js-formatter` | ✅ |
| JS Minifier | `/js-minifier` | ✅ |
| HTML Minifier | `/html-minifier` | ✅ |
| Lorem Ipsum | `/lorem-ipsum` | ✅ |
| Fake Data | `/fake-data` | ✅ |
| Random String | `/random-string` | ✅ |
| Password Generator | `/password-generator` | ✅ |
| QR Generator | `/qr-generator` | ✅ |
| QR Reader | `/qr-reader` (görselden; kamera ile tarama yok) | ✅ |

Hepsi iki dilli, tarayıcıda çalışır. Ağır kütüphaneler yalnızca kullanılınca indirilir.

## 3b. PDF, görsel, dönüştürücü ve SEO araçları (tamamlandı, 27.12.2026)

| Araç | Adres | Durum |
|---|---|---|
| CSV → JSON | `/csv-to-json` | ✅ |
| JSON → CSV | `/json-to-csv` | ✅ |
| Görsel sıkıştırma | `/image-compressor` | ✅ |
| WebP dönüştürücü | `/webp-converter` | ✅ |
| Görsel boyutlandırma | `/image-resizer` | ✅ |
| PDF birleştirme | `/pdf-merger` | ✅ |
| PDF ayırma | `/pdf-splitter` | ✅ |
| Meta etiket üretici | `/meta-tag-generator` | ✅ |
| Sitemap üretici | `/sitemap-generator` | ✅ |
| PDF sıkıştırma | `/pdf-compressor` | ✅ (metni koru / görsele çevir) |
| PDF'den Word'e | `/pdf-to-word` | ✅ (yalnızca metin; düzen ve görsel yok, taranmış PDF okunmaz) |

Listeden çıkarılanlar: yapay zekâ araçları (ücretli API gerektiriyor, ücretli araç istenmiyor).

## 4–7. Proje genelindeki diğer işler

| İş | Durum |
|---|---|
| Privacy (localStorage favorileri anlatılmalı), Terms, About, Contact | ⬜ |
| `npm audit` açıkları (Next.js güncellemesi dahil) | ⬜ |
| Kalan lint sorunları (11 hata, 25 uyarı) | ⬜ |
| SEO metinleri, araç açıklama içerikleri | ⬜ |
| `output: "export"`, yönlendirmeler, CMP, ads.txt, AdSense | ⬜ |

## 8. SEO inceleme ve aksiyon listesi (27.12.2026)

Ölçüm: production build'deki HTML dosyaları ve canlı site. Canlıda yeni araçlar yayında, sitemap'te 174 adres var (87 sayfa × 2 dil).

### Zaten iyi olanlar
✅ Sayfaların başlık ve açıklamaları benzersiz · ✅ canonical ve hreflang (x-default dahil) · ✅ sitemap.xml ve robots.txt · ✅ `<html lang>` · ✅ `toolsetapp.com` → `www` 308 · ✅ bulunmayan adres 404 dönüyor · ✅ sayfalar statik

### A. Hızlı teknik düzeltmeler (önce bunlar)

| # | Aksiyon | Bulgu | Etki | Efor | Durum |
|---|---|---|---|---|---|
| A1 | Paylaşım görseli (`og:image`) ve Twitter kartı | Hiçbir sayfada görsel yok; ana sayfa ve kategorilerde Open Graph da yok | Orta | Küçük | ✅ |
| A2 | Yapılandırılmış veri (JSON-LD): `WebApplication`, `BreadcrumbList`, ana sayfada `WebSite` | Hiç yok | Orta | Küçük | ✅ |
| A3 | Ana sayfa başlığı ve açıklaması PDF, görsel, QR araçlarını da anlatsın | Hâlâ yalnızca "geliştirici araçları" diyor; başlıkta marka yok | Yüksek | Küçük | ✅ |
| A4 | Kategori açıklamalarındaki küçük harf hatası | "Free pdf tools", "Ücretsiz seo araçları" | Düşük | Küçük | ✅ |
| A5 | Regex Cheat Sheet sayfasında iki `h1` | `components/regex/RegexCheatSheet.tsx` | Düşük | Küçük | ✅ |
| A6 | Boş AI kategorisi sayfası üretilmesin | `noindex` ama hâlâ açılıyor | Düşük | Küçük | ✅ |
| A7 | Uzun başlıkları ve kısa açıklamaları düzelt | 33 başlık 60 karakterden uzun, 24 açıklama 70 karakterden kısa | Orta | Orta | ✅ |

### B. İçerik (en büyük etki)

| # | Aksiyon | Bulgu | Etki | Efor | Durum |
|---|---|---|---|---|---|
| B1 | Araç sayfalarına "nasıl kullanılır", örnek ve sık sorulanlar | Sayfa başına ortanca 104 kelime (arayüz yazıları dahil). AdSense onayı için de gerekli | Yüksek | Büyük | ✅ 80 araç |
| B2 | B1'e aranma ihtimali yüksek 15 araçla başla (PDF birleştir/sıkıştır/düzenle, görsel sıkıştır, QR, JSON biçimlendir, şifre üretici …) | Arama hacmi ölçülmedi, Search Console ile doğrulanmalı | Yüksek | Orta | ✅ |
| B3 | Kategori sayfalarına tanıtım metni | Örn. `/tr/category/pdf` yaklaşık 46 kelime | Orta | Küçük | ⬜ |
| B4 | Başlıklarda ayırt edici özellik: "dosya yüklemeden", "kayıtsız" | Kalıp şu an "… Online Free" | Orta | Küçük | ⬜ |
| B5 | Privacy, Terms, About, Contact sayfaları | Yok. Güven sinyali ve AdSense şartı | Yüksek | Orta | ⬜ |

### C. Ölçüm ve hız

| # | Aksiyon | Bulgu | Kim | Durum |
|---|---|---|---|---|
| C1 | Google Search Console'da siteyi doğrula, sitemap gönder; Bing Webmaster | Durumu koddan görülemiyor | Siz | ⬜ |
| C2 | PageSpeed Insights ile Core Web Vitals ölç | Sayfa başına yaklaşık 340 KB sıkıştırılmış JavaScript; hız ölçülmedi | Birlikte | ⬜ |
| C3 | JavaScript'i küçült (arama ve çeviri verisi her sayfada istemciye gidiyor olabilir) | C2 sonucuna göre; ana sayfa HTML'i açılmış halde yaklaşık 330 KB | Kod | ⬜ |
| C4 | Web manifest ve Apple dokunma simgesi | Yok | Kod | ⬜ |

### D. Büyüme (A ve B'den sonra)

| # | Aksiyon | Not | Durum |
|---|---|---|---|
| D1 | Yeni diller (ör. es, pt, de) | Altyapı hazır; önce içerik (B1) oturmalı | ⬜ |
| D2 | Dış bağlantı: araç dizinleri, ürün tanıtım siteleri, GitHub | Kod işi değil | ⬜ |
| D3 | Cloudflare'e taşırken yönlendirmeleri `public/_redirects` içine al | Yapılmazsa eski adresler 404 olur | ⬜ |

**A maddeleri uygulandı** (`seo-iyilestirme` dalı; ölçümler yeni build üzerinde). Paylaşım görseli dil başına bir tane: `app/[lang]/og.png`. Aracı olmayan AI ve Güvenlik kategorileri artık 404.

B2 yapıldı: metinler `lib/i18n/locales/<dil>/content.json` içinde; yeni araca içerik eklemek için aynı dosyaya adres adıyla kayıt yeterli.

**Kalan sıra:** C1 → B5 (iletişim e-postası bekliyor) → B4 → diğerleri.
